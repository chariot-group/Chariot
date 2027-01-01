import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnGatewayInit,
    ConnectedSocket,
    MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { InternalServerErrorException, Logger, UnauthorizedException } from '@nestjs/common';
import { SessionService } from '@/resources/session/session.service';
import { RedisService } from '@/redis/redis.service';
import { AdventureUserService } from '@/common/adventure/adventure-user.service';
import { SessionLiveMetrics } from '@/metrics/session-live.metrics';
import { CreateSessionDto } from '@/resources/session/dto/create-session.dto';
import { JoinSessionDto } from '@/resources/session/dto/join-session.dto';
import { SessionWithParticipants } from '@/resources/session/entities/session.model';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import jwksRsa from 'jwks-rsa';
import path from 'path';

interface AuthenticatedSocket extends Socket {
    user?: {
        keycloakId: string;
        email: string;
        username: string;
    };
    /** Rooms session (id session) encore jointes ; à la coupure Socket.IO, `rooms` peut déjà être vide. */
    sessionRoomIds?: Set<string>;
    /** Résolu à la fin de l'authentification JWT (`true` si le client est authentifié). */
    authReady?: Promise<boolean>;
}

@WebSocketGateway({
    cors: {
        origin: true,
        credentials: true,
    },
    namespace: '/session',
    path: '/ws',
    allowEIO3: true,
})
export class SessionGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(SessionGateway.name);
    private readonly SERVICE_NAME = SessionGateway.name;
    /** Délai avant de notifier une déconnexion WS (reconnexion rapide / refresh client). */
    private static readonly DISCONNECT_NOTIFY_MS = 3_000;
    private readonly pendingDisconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

    private jwksClient: jwksRsa.JwksClient;
    private keycloakInternalUrl: string;
    private keycloakExternalUrl: string;
    private realm: string;

    constructor(
        private readonly sessionService: SessionService,
        private readonly redisService: RedisService,
        private readonly adventureUserService: AdventureUserService,
        private readonly configService: ConfigService,
        private readonly liveMetrics: SessionLiveMetrics,
    ) {
        this.keycloakInternalUrl = this.configService.get<string>('KEYCLOAK_INTERNAL_URL');
        this.keycloakExternalUrl = this.configService.get<string>('KEYCLOAK_URL');
        this.realm = this.configService.get<string>('KEYCLOAK_REALM');

        const jwksUri = `${this.keycloakInternalUrl}/realms/${this.realm}/protocol/openid-connect/certs`;

        this.jwksClient = jwksRsa({
            jwksUri,
            cache: true,
            cacheMaxAge: 86400000,
        });
    }

    afterInit() {
        void this.sessionService.markConnectedParticipantsDisconnected().catch((error: any) => {
            this.logger.error(
                `Failed to reconcile presence after restart: ${error.message}`,
                null,
                this.SERVICE_NAME,
            );
        });

        // Écouter les expirations Redis pour fermer automatiquement les sessions
        this.redisService.onSessionExpired('gateway', async (sessionId: string) => {
            this.logger.verbose(`Session ${sessionId} expired via Redis TTL`, this.SERVICE_NAME);
            let start: number = Date.now();
            const evictedUserIds: string[] = await this.sessionService.expireSession(sessionId);

            await this.redisService.clearTokens(sessionId);
            // Notifier tous les clients dans la room et les déconnecter de la room
            this.server.to(sessionId).emit('session:expired', { sessionId });
            this.server.in(sessionId).socketsLeave(sessionId);
            let duration: number = (Date.now() - start) / 1000;

            this.logger.verbose(`Evicted ${evictedUserIds.length} participants from session ${sessionId} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        });

    }

    async handleConnection(client: AuthenticatedSocket) {
        client.authReady = this.authenticateClient(client);
        // Le client émet `session:join` dès `connect`, avant la fin de la vérification JWT (asynchrone) :
        // sans cette barrière le handler tourne avec `client.user` indéfini et le MJ n'entre jamais dans la room.
        // `use` est posé de façon synchrone, avant que Nest ne lie les handlers de messages.
        client.use((_packet, next) => {
            void client.authReady!.then((authenticated) => {
                next(authenticated ? undefined : new Error('Unauthorized'));
            });
        });
        await client.authReady;
    }

    private async authenticateClient(client: AuthenticatedSocket): Promise<boolean> {
        try {
            let start: number = Date.now();
            const token = client.handshake.auth?.token
                || client.handshake.headers?.authorization?.split(' ')[1]
                || (client.handshake.query?.token as string);

            if (!token) {
                let message: string = 'No token provided';
                this.logger.warn(message, this.SERVICE_NAME);
                throw new UnauthorizedException(message);
            }

            const decoded = await this.verifyToken(token);

            client.user = {
                keycloakId: decoded.sub,
                email: decoded.email,
                username: decoded.preferred_username,
            };
            let duration: number = (Date.now() - start) / 1000;

            this.logger.debug(`Client connected: ${client.user.username} (${client.id}) in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
            this.liveMetrics.recordWs('connect');
            return true;
        } catch (error: any) {
            let message: string = `Connection rejected: ${error.message}`;
            this.logger.warn(message, this.SERVICE_NAME);
            this.liveMetrics.recordWs('reject');
            client.emit('error', { message });
            client.disconnect();
            return false;
        }
    }

    handleDisconnect(client: AuthenticatedSocket) {
        if (!client.user) {
            return;
        }
        this.logger.debug(`Client disconnected: ${client.user.username} (${client.id})`, this.SERVICE_NAME);
        this.liveMetrics.recordWs('disconnect');

        const tracked = client.sessionRoomIds ? [...client.sessionRoomIds] : [];
        const fromRooms = [...client.rooms].filter(r => r !== client.id);
        const sessionIds = [...new Set([...tracked, ...fromRooms])];

        const payload = {
            userId: client.user.keycloakId,
            username: client.user.username,
        };

        for (const sessionId of sessionIds) {
            this.scheduleParticipantDisconnected(sessionId, payload.userId, payload.username);
        }
    }

    private disconnectTimerKey(sessionId: string, userId: string): string {
        return `${sessionId}:${userId}`;
    }

    private cancelPendingParticipantDisconnect(sessionId: string, userId: string): void {
        const key = this.disconnectTimerKey(sessionId, userId);
        const timer = this.pendingDisconnectTimers.get(key);
        if (!timer) return;
        clearTimeout(timer);
        this.pendingDisconnectTimers.delete(key);
    }

    private scheduleParticipantDisconnected(sessionId: string, userId: string, username: string): void {
        this.cancelPendingParticipantDisconnect(sessionId, userId);
        const key = this.disconnectTimerKey(sessionId, userId);
        const timer = setTimeout(() => {
            this.pendingDisconnectTimers.delete(key);
            this.server.to(sessionId).emit('session:participant-disconnected', { userId, username });
            this.sessionService.disconnectParticipant(sessionId, userId).catch((err: any) => {
                this.logger.error(`Error handling disconnect for session ${sessionId}: ${err.message}`, null, this.SERVICE_NAME);
            });
        }, SessionGateway.DISCONNECT_NOTIFY_MS);
        this.pendingDisconnectTimers.set(key, timer);
    }

    /** Extracts SessionWithParticipants from either a raw session or an IResponse wrapper. */
    private extractSession(result: any): SessionWithParticipants {
        return result?.data ?? result;
    }

    private emitSessionError(client: AuthenticatedSocket, message: string, error: any): void {
        const status = error?.status ?? error?.getStatus?.();
        if (typeof status === 'number' && status < 500) {
            this.logger.debug(message, this.SERVICE_NAME);
        } else {
            this.logger.error(message, null, this.SERVICE_NAME);
        }
        client.emit('session:error', { message });
    }

    private trackSessionRoom(client: AuthenticatedSocket, sessionId: string): void {
        if (!client.sessionRoomIds) {
            client.sessionRoomIds = new Set();
        }
        client.sessionRoomIds.add(sessionId);
    }

    private untrackSessionRoom(client: AuthenticatedSocket, sessionId: string): void {
        client.sessionRoomIds?.delete(sessionId);
    }

    @SubscribeMessage('session:create')
    async handleCreateSession(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: CreateSessionDto,
    ) {
        try {
            let start: number = Date.now();
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.create(data, client.user.keycloakId));

            client.join(session.id);
            this.trackSessionRoom(client, session.id);
            client.emit('session:created', { session });
            let duration: number = (Date.now() - start) / 1000;

            this.logger.debug(`Session ${session.id} created by ${client.user.username} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        } catch (error: any) {
            this.emitSessionError(client, `Session creation failed: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:join')
    async handleJoinSession(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string } & JoinSessionDto,
    ) {
        try {
            let start: number = Date.now();
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.join(data.sessionId, data, client.user.keycloakId));
            this.cancelPendingParticipantDisconnect(session.id, client.user.keycloakId);

            client.join(session.id);
            this.trackSessionRoom(client, session.id);

            const joinedParticipant = session.participants.find((p) => p.userId === client.user.keycloakId);

            // Notifier les autres participants — utiliser le roster persisté : le client peut envoyer
            // `characterId: null` au WS (ex. reconnect avant hydratation Redux) alors que le join HTTP
            // a déjà associé un personnage (`join` conserve `existingParticipant.characterId`).
            const rosterCharacterId = joinedParticipant?.characterId ?? data.characterId ?? null;

            client.to(session.id).emit('session:participant-joined', {
                userId: client.user.keycloakId,
                username: client.user.username,
                characterId: rosterCharacterId,
                status: joinedParticipant?.status ?? 'connected',
            });

            client.emit('session:joined', { session });

            const currentTokens = await this.redisService.getTokens(data.sessionId);
            client.emit('session:token-updated', { tokensByUser: currentTokens });

            let duration: number = (Date.now() - start) / 1000;
            this.logger.debug(`${client.user.username} joined session ${session.id} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        } catch (error: any) {
            this.emitSessionError(client, `Failed to join session: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:leave')
    async handleLeaveSession(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string },
    ) {
        try {
            let start: number = Date.now();
            /* Snapshot avant leave : après suppression le personnage n’est plus dans le roster. */
            const preDetails = await this.sessionService.findParticipants(data.sessionId);
            const leavingParticipant = preDetails.data.participants.find(
                (p) => p.userId === client.user.keycloakId,
            );
            if (leavingParticipant?.sessionId) {
                this.cancelPendingParticipantDisconnect(leavingParticipant.sessionId, client.user.keycloakId);
            }
            const leavingCharacterId: string | null = leavingParticipant?.characterId ?? null;

            const leaveResult = await this.sessionService.leave(data.sessionId, client.user.keycloakId);
            const session: SessionWithParticipants = this.extractSession(leaveResult);
            const roomId = session.id;

            client.leave(roomId);
            this.untrackSessionRoom(client, roomId);

            /* Après leave(), le socket n’est plus dans la room : client.to() est peu fiable ; le namespace cible correctement les participants restants. */
            this.server.to(roomId).emit('session:participant-left', {
                userId: client.user.keycloakId,
                username: client.user.username,
                characterId: leavingCharacterId,
            });

            /* FR-session-lobby-wheel-deposit: synchroniser le pool de wheels après libération. */
            if (leaveResult.tokensByUser) {
                this.server.to(roomId).emit('session:token-updated', {
                    tokensByUser: leaveResult.tokensByUser,
                });
            }

            client.emit('session:left', { sessionId: data.sessionId });

            // Si la session est close, notifier tout le monde
            if (session.status === 'closed') {
                this.server.to(roomId).emit('session:closed', { sessionId: data.sessionId });
            }
            let duration: number = (Date.now() - start) / 1000;

            this.logger.debug(`${client.user.username} left session ${roomId} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        } catch (error: any) {
            this.emitSessionError(client, `Failed to leave session: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:launch')
    async handleLaunchSession(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string },
    ) {
        try {
            let start: number = Date.now();
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.launch(data.sessionId, client.user.keycloakId));
            const roomId = session.id;

            this.server.to(roomId).emit('session:launched', {
                session,
                expiresAt: session.expiresAt,
            });
            let duration: number = (Date.now() - start) / 1000;

            this.logger.debug(`Session ${roomId} launched by ${client.user.username} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        } catch (error: any) {
            const response = error?.response;
            if (response && typeof response === 'object' && response.code === 'WHEEL_QUOTA_MISMATCH') {
                client.emit('session:error', {
                    code: 'WHEEL_QUOTA_MISMATCH',
                    message: response.message ?? 'Wheel quota mismatch',
                });
                return;
            }
            this.emitSessionError(client, `Failed to launch session: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:change-character')
    async handleChangeCharacter(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string; characterId: string },
    ) {
        try {
            let start: number = Date.now();
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.changeCharacter(data.sessionId, data.characterId, client.user.keycloakId));
            const roomId = session.id;

            this.server.to(roomId).emit('session:participant-character-changed', {
                userId: client.user.keycloakId,
                characterId: data.characterId,
            });

            let duration: number = (Date.now() - start) / 1000;
            this.logger.debug(`${client.user.username} changed character in session ${roomId} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        } catch (error: any) {
            this.emitSessionError(client, `Failed to change character: ${error.message}`, error);
        }
    }

    /**
     * Diffuse une mise à jour de fiche personnage aux autres participants (émetteur exclu).
     * Convention Socket.IO : `sessionId` dans le body est le code OTP (même valeur que pour `session:join`), pas l'id technique interne.
     */
    @SubscribeMessage('session:character-sheet-updated')
    async handleCharacterSheetUpdated(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string; characterId: string; linkedPlayerId?: string },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const cid = (data.characterId ?? '').trim();
            if (!cid) {
                client.emit('session:error', { message: 'Missing characterId' });
                return;
            }
            const decision = this.sessionService.canBroadcastCharacterSheetUpdate(
                session,
                client.user.keycloakId,
                cid,
                data.linkedPlayerId,
            );
            if (decision.ok === false) {
                client.emit('session:error', { message: decision.reason });
                return;
            }
            client.to(session.id).emit('session:character-sheet-updated', { characterId: cid });
            this.logger.debug(
                `${client.user.username} broadcast character sheet update ${cid} in session ${session.id}`,
                this.SERVICE_NAME,
            );
        } catch (error: any) {
            this.emitSessionError(client, `Failed to broadcast character sheet update: ${error.message}`, error);
        }
    }

    /**
     * FR-session-combat-navigation — diffuse l'état du combat (tracker) du MJ aux joueurs.
     * Convention : `sessionId` = code OTP (cf. session:join).
     */
    @SubscribeMessage('session:battle-state-updated')
    async handleBattleStateUpdated(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string; state: Record<string, unknown> },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const me = session.participants.find((p) => p.userId === client.user.keycloakId);
            if (!me || me.status !== 'gameMaster') {
                client.emit('session:error', { message: 'Only the game master can broadcast battle state' });
                return;
            }
            if (!data.state || typeof data.state !== 'object') {
                client.emit('session:error', { message: 'Missing battle state payload' });
                return;
            }
            client.to(session.id).emit('session:battle-state-updated', { state: data.state });
            this.logger.debug(
                `${client.user.username} broadcast battle state in session ${session.id}`,
                this.SERVICE_NAME,
            );
        } catch (error: any) {
            this.emitSessionError(client, `Failed to broadcast battle state: ${error.message}`, error);
        }
    }

    /**
     * FR-session-combat-navigation — un joueur demande le snapshot combat (reconnexion / arrivée tardive).
     * Relaie à la room ; le client MJ répond via session:battle-state-updated.
     */
    @SubscribeMessage('session:request-battle-state')
    async handleRequestBattleState(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const me = session.participants.find((p) => p.userId === client.user.keycloakId);
            if (!me) {
                client.emit('session:error', { message: 'Not a session participant' });
                return;
            }
            client.to(session.id).emit('session:battle-state-requested', {
                requestedBy: client.user.keycloakId,
            });
            this.logger.debug(
                `${client.user.username} requested battle state in session ${session.id}`,
                this.SERVICE_NAME,
            );
        } catch (error: any) {
            this.emitSessionError(client, `Failed to request battle state: ${error.message}`, error);
        }
    }

    /**
     * FR-session-combat-navigation — relaye une saisie d'initiative préparatoire du joueur vers le MJ.
     * Le client MJ reste l'autorité qui valide le contexte combat et rebroadcast l'état final.
     */
    @SubscribeMessage('session:player-initiative-submitted')
    async handlePlayerInitiativeSubmitted(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string; characterId: string; initiative: number },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const me = session.participants.find((p) => p.userId === client.user.keycloakId);
            if (!me) {
                client.emit('session:error', { message: 'Not a session participant' });
                return;
            }
            if (me.status === 'gameMaster') {
                client.emit('session:error', { message: 'Game master cannot submit player initiative' });
                return;
            }
            if (!data.characterId || me.characterId !== data.characterId) {
                client.emit('session:error', { message: 'Player can only submit initiative for their own character' });
                return;
            }
            if (!Number.isFinite(data.initiative)) {
                client.emit('session:error', { message: 'Invalid initiative payload' });
                return;
            }

            client.to(session.id).emit('session:player-initiative-submitted', {
                userId: client.user.keycloakId,
                characterId: data.characterId,
                initiative: Math.trunc(Number(data.initiative)),
            });
            this.logger.debug(
                `${client.user.username} submitted preparatory initiative in session ${session.id}`,
                this.SERVICE_NAME,
            );
        } catch (error: any) {
            this.emitSessionError(client, `Failed to submit player initiative: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:player-concentration-updated')
    async handlePlayerConcentrationUpdated(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody()
        data: {
            sessionId: string;
            characterId: string;
            concentration: { spellName: string; spellLevel?: number; className?: string; sinceRound?: number } | null;
            pendingConcentrationCheck?: { damageAmount: number; dc: number } | null;
        },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const me = session.participants.find((p) => p.userId === client.user.keycloakId);
            if (!me) {
                client.emit('session:error', { message: 'Not a session participant' });
                return;
            }
            if (me.status === 'gameMaster') {
                client.emit('session:error', { message: 'Game master cannot submit player concentration updates' });
                return;
            }
            if (!data.characterId || me.characterId !== data.characterId) {
                client.emit('session:error', { message: 'Player can only submit concentration for their own character' });
                return;
            }

            const spellName = data.concentration?.spellName?.trim?.() ?? '';
            if (data.concentration != null && !spellName) {
                client.emit('session:error', { message: 'Invalid concentration payload' });
                return;
            }

            client.to(session.id).emit('session:player-concentration-updated', {
                userId: client.user.keycloakId,
                characterId: data.characterId,
                concentration: data.concentration,
                pendingConcentrationCheck: data.pendingConcentrationCheck ?? null,
            });
            this.logger.debug(
                `${client.user.username} submitted concentration update in session ${session.id}`,
                this.SERVICE_NAME,
            );
        } catch (error: any) {
            this.emitSessionError(client, `Failed to submit player concentration update: ${error.message}`, error);
        }
    }

    /** FR-tracker-concentration (Linked States) — relays the state a player gives with their spell; the GM client applies it. */
    @SubscribeMessage('session:player-concentration-states')
    async handlePlayerConcentrationStates(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody()
        data: {
            sessionId: string;
            characterId: string;
            concentrationId: string;
            targetRowIds: string[];
            removedRowIds?: string[];
            state: { kind: 'condition'; condition: string } | { kind: 'customEffect'; name: string };
        },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const me = session.participants.find((p) => p.userId === client.user.keycloakId);
            if (!me) {
                client.emit('session:error', { message: 'Not a session participant' });
                return;
            }
            if (me.status === 'gameMaster') {
                client.emit('session:error', { message: 'Game master cannot submit player concentration states' });
                return;
            }
            if (!data.characterId || me.characterId !== data.characterId) {
                client.emit('session:error', { message: 'Player can only submit concentration for their own character' });
                return;
            }

            const isText = (value: unknown, maxLength: number): value is string =>
                typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
            const { concentrationId, targetRowIds, removedRowIds = [], state } = data;
            const areRowIds = (value: unknown): value is string[] =>
                Array.isArray(value) && value.length <= 200 && value.every((rowId) => isText(rowId, 200));
            const validState =
                state?.kind === 'condition' && isText(state.condition, 40)
                    ? { kind: state.kind, condition: state.condition }
                    : state?.kind === 'customEffect' && isText(state.name, 40)
                      ? { kind: state.kind, name: state.name.trim() }
                      : null;
            const validTargets =
                areRowIds(targetRowIds) &&
                areRowIds(removedRowIds) &&
                targetRowIds.length + removedRowIds.length > 0;
            if (!validState || !validTargets || !isText(concentrationId, 200)) {
                client.emit('session:error', { message: 'Invalid concentration states payload' });
                return;
            }

            client.to(session.id).emit('session:player-concentration-states', {
                userId: client.user.keycloakId,
                characterId: data.characterId,
                concentrationId,
                targetRowIds,
                removedRowIds,
                state: validState,
            });
            this.logger.debug(
                `${client.user.username} submitted concentration states in session ${session.id}`,
                this.SERVICE_NAME,
            );
            // Acknowledges the relay: without it, the player client reports that the state was not sent.
            return { ok: true };
        } catch (error: any) {
            this.emitSessionError(client, `Failed to submit player concentration states: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:close')
    async handleCloseSession(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string },
    ) {
        try {
            let start: number = Date.now();
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.close(data.sessionId, client.user.keycloakId));
            const roomId = session.id;

            await this.redisService.clearTokens(data.sessionId);
            this.server.to(roomId).emit('session:closed', { sessionId: data.sessionId });
            this.server.in(roomId).socketsLeave(roomId);

            let duration: number = (Date.now() - start) / 1000;
            this.logger.debug(`Session ${roomId} closed by ${client.user.username} in ${duration.toFixed(3)}s`, this.SERVICE_NAME);
        } catch (error: any) {
            this.emitSessionError(client, `Failed to close session: ${error.message}`, error);
        }
    }

    @SubscribeMessage('session:add-token')
    async handleAddToken(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const maxTokens = session.participants.length;
            const userId = client.user.keycloakId;
            const balanceError = await this.getInsufficientBalanceError(data.sessionId, userId, 1);
            if (balanceError) {
                if (balanceError.code === 'BALANCE_CHECK_FAILED') {
                    this.logger.error(balanceError.message, null, this.SERVICE_NAME);
                } else {
                    this.logger.warn(balanceError.message, this.SERVICE_NAME);
                }
                client.emit('session:error', balanceError);
                return;
            }
            const updated = await this.redisService.addToken(data.sessionId, userId, maxTokens);
            if (updated === null) {
                this.logger.warn('Token limit reached', this.SERVICE_NAME);
                client.emit('session:error', { code: 'TOKEN_LIMIT_REACHED', message: 'Token limit reached' });
                return;
            }
            this.server.to(session.id).emit('session:token-updated', { tokensByUser: updated });
        } catch (error: any) {
            this.logger.error(`Failed to add token: ${error.message}`, null, this.SERVICE_NAME);
            client.emit('session:error', {
                code: 'TOKEN_DEPOSIT_FAILED',
                message: `Failed to add token: ${error.message}`,
            });
        }
    }

    @SubscribeMessage('session:remove-token')
    async handleRemoveToken(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const updated = await this.redisService.removeToken(data.sessionId, client.user.keycloakId);
            if (updated === null) {
                client.emit('session:error', { message: 'No token to remove' });
                return;
            }
            this.server.to(session.id).emit('session:token-updated', { tokensByUser: updated });
        } catch (error: any) {
            this.logger.error(`Failed to remove token: ${error.message}`, null, this.SERVICE_NAME);
            client.emit('session:error', { message: `Failed to remove token: ${error.message}` });
        }
    }

    @SubscribeMessage('session:add-tokens')
    async handleAddTokens(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string; amount: number },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const maxTokens = session.participants.length;
            const userId = client.user.keycloakId;
            const requestedAmount = Math.max(0, Math.floor(data.amount ?? 0));
            if (requestedAmount <= 0) {
                client.emit('session:error', { message: 'Invalid token amount' });
                return;
            }
            const balanceError = await this.getInsufficientBalanceError(data.sessionId, userId, requestedAmount);
            if (balanceError) {
                if (balanceError.code === 'BALANCE_CHECK_FAILED') {
                    this.logger.error(balanceError.message, null, this.SERVICE_NAME);
                } else {
                    this.logger.warn(balanceError.message, this.SERVICE_NAME);
                }
                client.emit('session:error', balanceError);
                return;
            }
            const result = await this.redisService.addTokens(data.sessionId, userId, maxTokens, requestedAmount);
            if (result === null) {
                this.logger.warn('Token limit reached', this.SERVICE_NAME);
                client.emit('session:error', { code: 'TOKEN_LIMIT_REACHED', message: 'Token limit reached' });
                return;
            }
            this.server.to(session.id).emit('session:token-updated', { tokensByUser: result.tokens });
        } catch (error: any) {
            this.logger.error(`Failed to add tokens: ${error.message}`, null, this.SERVICE_NAME);
            client.emit('session:error', {
                code: 'TOKEN_DEPOSIT_FAILED',
                message: `Failed to add tokens: ${error.message}`,
            });
        }
    }

    @SubscribeMessage('session:remove-tokens')
    async handleRemoveTokens(
        @ConnectedSocket() client: AuthenticatedSocket,
        @MessageBody() data: { sessionId: string; amount: number },
    ) {
        try {
            const session: SessionWithParticipants = this.extractSession(await this.sessionService.findOne(data.sessionId));
            const result = await this.redisService.removeTokens(data.sessionId, client.user.keycloakId, data.amount);
            if (result === null) {
                client.emit('session:error', { message: 'No token to remove' });
                return;
            }
            this.server.to(session.id).emit('session:token-updated', { tokensByUser: result.tokens });
        } catch (error: any) {
            this.logger.error(`Failed to remove tokens: ${error.message}`, null, this.SERVICE_NAME);
            client.emit('session:error', { message: `Failed to remove tokens: ${error.message}` });
        }
    }

    private async getInsufficientBalanceError(
        sessionId: string,
        userId: string,
        amount: number,
    ): Promise<{ code: string; message: string } | null> {
        const tokens = await this.redisService.getTokens(sessionId);
        const currentDeposited = tokens[userId] ?? 0;
        let balance: number;
        try {
            balance = await this.adventureUserService.getBalance(userId);
        } catch (error: any) {
            return {
                code: 'BALANCE_CHECK_FAILED',
                message: error?.message ?? 'Failed to verify token balance',
            };
        }
        if (currentDeposited + amount > balance) {
            return {
                code: 'INSUFFICIENT_TOKEN_BALANCE',
                message: 'Insufficient token balance',
            };
        }
        return null;
    }

    private async verifyToken(token: string): Promise<any> {
        return new Promise((resolve, reject) => {
            const decodedHeader = jwt.decode(token, { complete: true });

            if (!decodedHeader || typeof decodedHeader === 'string') {
                let message: string = 'Invalid token structure';
                this.logger.debug(message, this.SERVICE_NAME);
                return reject(new UnauthorizedException(message));
            }

            const kid = decodedHeader.header.kid;

            if (!kid) {
                let message: string = 'No kid in token header';
                this.logger.debug(message, this.SERVICE_NAME);
                return reject(new UnauthorizedException(message));
            }

            this.jwksClient.getSigningKey(kid, (err, key) => {
                if (err) {
                    let message: string = `Error getting signing key: ${err.message}`;
                    this.logger.error(message, err.stack, this.SERVICE_NAME);
                    return reject(err);
                }

                const signingKey = key.getPublicKey();

                jwt.verify(
                    token,
                    signingKey,
                    { algorithms: ['RS256'] },
                    (verifyErr, decoded) => {
                        if (verifyErr) {
                            let message: string = `Error verifying token: ${verifyErr.message}`;
                            this.logger.debug(message, this.SERVICE_NAME);
                            return reject(new UnauthorizedException(message));
                        }

                        const validIssuers = [
                            `${this.keycloakInternalUrl}/realms/${this.realm}`,
                            `${this.keycloakExternalUrl}/realms/${this.realm}`,
                        ].filter(Boolean);

                        const payload = decoded as jwt.JwtPayload;
                        if (payload.iss && !validIssuers.includes(payload.iss)) {
                            let message: string = 'Invalid token issuer';
                            this.logger.warn(`${message}: ${payload.iss}. Expected one of: ${validIssuers.join(', ')}`, this.SERVICE_NAME);
                            return reject(new UnauthorizedException(message));
                        }

                        resolve(decoded);
                    },
                );
            });
        });
    }
}
