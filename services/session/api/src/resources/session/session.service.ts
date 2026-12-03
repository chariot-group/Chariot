import {
    Injectable,
    Logger,
    NotFoundException,
    ForbiddenException,
    BadRequestException,
    GoneException,
    InternalServerErrorException,
    HttpException,
    OnModuleInit,
    OnModuleDestroy,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '@/prisma/prisma.service';
import { RedisService } from '@/redis/redis.service';
import { CreateSessionDto } from '@/resources/session/dto/create-session.dto';
import { JoinSessionDto } from '@/resources/session/dto/join-session.dto';
import { ParticipantStatus, Prisma, SessionStatus } from '@prisma/client';
import { SessionParticipant, SessionWithParticipants, SessionParticipantsDetails } from '@/resources/session/entities/session.model';
import { IResponse } from '@/common/dtos/response.dto';
import { sumTokenMap } from '@/resources/session/session-wheel-quota';
import { buildLaunchMembers } from '@/resources/session/session-launch-snapshot';
import { SessionLiveMetrics } from '@/metrics/session-live.metrics';

@Injectable()
export class SessionService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(SessionService.name);
    private readonly SERVICE_NAME = SessionService.name;

    private static readonly EXPIRATION_HOURS: number = 8;
    private static readonly EXPIRATION_SECONDS: number = (SessionService.EXPIRATION_HOURS) * 60 * 60;
    private static readonly SWEEP_MS = 15_000;
    /** Relectures après P2002 / P2025 : Postgres annule la transaction, on recommence. */
    private static readonly CREATE_RACE_ATTEMPTS = 3;

    private sweepTimer: ReturnType<typeof setInterval> | null = null;

    private static readonly CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    private static readonly CODE_LENGTH = 6;

    private generateCode(): string {
        const alphabet = SessionService.CODE_ALPHABET;
        const bytes = randomBytes(SessionService.CODE_LENGTH);
        return Array.from(bytes)
            .map((b) => alphabet[b % alphabet.length])
            .join('');
    }

    private async generateUniqueCode(): Promise<string> {
        let code: string;
        let exists: boolean;
        do {
            code = this.generateCode();
            exists = !!(await this.prisma.session.findFirst({ where: { code } }));
        } while (exists);
        return code;
    }

    constructor(
        private readonly prisma: PrismaService,
        private readonly redisService: RedisService,
        private readonly liveMetrics: SessionLiveMetrics,
    ) { }

    onModuleInit(): void {
        void this.sweepStaleSessions();
        this.sweepTimer = setInterval(() => {
            void this.sweepStaleSessions();
        }, SessionService.SWEEP_MS);
        this.sweepTimer.unref?.();
    }

    onModuleDestroy(): void {
        if (this.sweepTimer) {
            clearInterval(this.sweepTimer);
            this.sweepTimer = null;
        }
    }

    private async _findSessionById(id: string): Promise<SessionWithParticipants | null> {
        return this.prisma.session.findFirst({
            where: { id, deletedAt: null },
            include: { participants: true },
        });
    }

    private async _findSession(code: string): Promise<SessionWithParticipants> {
        const session: SessionWithParticipants | null = await this.prisma.session.findFirst({
            where: { code },
            include: { participants: true },
        });

        if (!session) {
            const message: string = `Session with code ${code} not found`;
            this.logger.debug(message, this.SERVICE_NAME);
            throw new NotFoundException(message);
        }

        if (session.deletedAt !== null) {
            const message: string = `Session with code ${code} is deleted`;
            this.logger.debug(message, this.SERVICE_NAME);
            throw new GoneException(message);
        }

        if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
            const message: string = `Session with code ${code} is expired since ${session.expiresAt}`;
            this.logger.warn(message, this.SERVICE_NAME);
            await this.expireSession(session.id);
            throw new ForbiddenException(message);
        }

        if (session.status === SessionStatus.closed) {
            const message: string = `Session with code ${code} is closed`;
            this.logger.debug(message, this.SERVICE_NAME);
            throw new GoneException(message);
        }

        return session;
    }

    async create(createSessionDto: CreateSessionDto, userId: string): Promise<IResponse<SessionWithParticipants>> {
        try {
            const start: number = Date.now();
            return await this.createHandlingParticipantRace(createSessionDto, userId, start);
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error creating session for user ${userId}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    /**
     * Postgres annule la transaction dès qu'une écriture échoue.
     * P2002 (participant déjà créé par un appel parallèle) et P2025
     * (participant parti entre la lecture et l'update) relancent la transaction,
     * qui relit alors la session et rejoint au lieu de répondre 500.
     */
    private async createHandlingParticipantRace(
        createSessionDto: CreateSessionDto,
        userId: string,
        start: number,
    ): Promise<IResponse<SessionWithParticipants>> {
        let lastError: unknown;
        for (let attempt = 1; attempt <= SessionService.CREATE_RACE_ATTEMPTS; attempt++) {
            try {
                return await this.prisma.$transaction((tx) =>
                    this.createInTransaction(tx, createSessionDto, userId, start),
                );
            } catch (error: unknown) {
                if (!this.isParticipantRace(error) || attempt === SessionService.CREATE_RACE_ATTEMPTS) {
                    throw error;
                }
                lastError = error;
            }
        }
        throw lastError;
    }

    private isParticipantRace(error: unknown): boolean {
        if (typeof error !== 'object' || error === null || !('code' in error)) {
            return false;
        }
        const code = (error as { code?: string }).code;
        return code === 'P2002' || code === 'P2025';
    }

    private async createInTransaction(
        tx: Prisma.TransactionClient,
        createSessionDto: CreateSessionDto,
        userId: string,
        start: number,
    ): Promise<IResponse<SessionWithParticipants>> {
        // Si une session active existe déjà pour cette campagne, le créateur la rejoint
        const existingSession = await tx.session.findFirst({
            where: {
                creatorUserId: userId,
                creatorCampaignId: createSessionDto.campaignId,
                status: { not: SessionStatus.closed },
                deletedAt: null,
                OR: [
                    { expiresAt: { gt: new Date() } },
                    {
                        expiresAt: null,
                        status: SessionStatus.activated,
                    },
                ],
            },
            include: { participants: true },
        });

        if (existingSession) {
            const existingParticipant = existingSession.participants.find(p => p.userId === userId);
            if (existingParticipant) {
                await tx.sessionParticipant.update({
                    where: { id: existingParticipant.id },
                    data: { status: ParticipantStatus.gameMaster, characterId: null },
                });
            } else {
                await tx.sessionParticipant.create({
                    data: {
                        sessionId: existingSession.id,
                        userId,
                        characterId: null,
                        status: ParticipantStatus.gameMaster,
                    },
                });
            }
            const updated = await tx.session.findFirst({
                where: { id: existingSession.id, deletedAt: null },
                include: { participants: true },
            });
            const message: string = `User ${userId} rejoined existing session #${existingSession.id} for campaign ${createSessionDto.campaignId} in ${Date.now() - start}ms`;
            this.logger.log(message, this.SERVICE_NAME);
            this.liveMetrics.recordLifecycle('rejoined');
            return { message, data: updated };
        }

        const code = await this.generateUniqueCode();
        const session: SessionWithParticipants = await tx.session.create({
            data: {
                code,
                creatorUserId: userId,
                creatorCampaignId: createSessionDto.campaignId,
                status: SessionStatus.activated,
                participants: {
                    create: {
                        userId,
                        characterId: null,
                        status: ParticipantStatus.gameMaster,
                    },
                },
            },
            include: { participants: true },
        });

        const message: string = `Session #${session.id} created in ${Date.now() - start}ms`;
        this.logger.log(message, this.SERVICE_NAME);
        this.liveMetrics.recordLifecycle('created');
        return { message, data: session };
    }

    async findOne(code: string): Promise<IResponse<SessionWithParticipants>> {
        try {
            const start: number = Date.now();
            const session: SessionWithParticipants = await this._findSession(code);

            const message: string = `Session with code ${code} found in ${Date.now() - start}ms`;
            this.logger.debug(message, this.SERVICE_NAME);
            return { message, data: session };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error retrieving session with code ${code}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async findAllByUser(userId: string): Promise<IResponse<SessionWithParticipants[]>> {
        try {
            const start: number = Date.now();
            const sessions: SessionWithParticipants[] = await this.prisma.session.findMany({
                where: {
                    deletedAt: null,
                    OR: [
                        { creatorUserId: userId },
                        { participants: { some: { userId } } },
                    ],
                },
                include: { participants: true },
                orderBy: { createdAt: 'desc' },
            });

            const message: string = `Found ${sessions.length} session(s) for user ${userId} in ${Date.now() - start}ms`;
            this.logger.debug(message, this.SERVICE_NAME);
            return { message, data: sessions };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error retrieving sessions for user ${userId}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async launch(code: string, userId: string): Promise<IResponse<SessionWithParticipants>> {
        try {
            const start: number = Date.now();
            const session: SessionWithParticipants = await this._findSession(code);

            if (session.creatorUserId !== userId) {
                const message: string = `User ${userId} is not the creator of session with code ${code}`;
                this.logger.warn(message, this.SERVICE_NAME);
                throw new ForbiddenException(message);
            }

            if (session.status !== SessionStatus.activated) {
                const message: string = `Session with code ${code} cannot be launched from status "${session.status}"`;
                this.logger.warn(message, this.SERVICE_NAME);
                throw new BadRequestException(message);
            }

            /* FR-session-lobby-wheel-deposit: égalité exacte requise pour lancer. */
            const tokensByUser = await this.redisService.getTokens(code);
            const totalDeposited = sumTokenMap(tokensByUser);
            const quota = session.participants.length;
            if (totalDeposited !== quota) {
                const message: string = `Session with code ${code} cannot be launched: wheel quota mismatch (deposited=${totalDeposited}, required=${quota})`;
                this.logger.warn(message, this.SERVICE_NAME);
                throw new BadRequestException({
                    code: 'WHEEL_QUOTA_MISMATCH',
                    message,
                    deposited: totalDeposited,
                    required: quota,
                });
            }

            const launchedAt: Date = new Date();
            const expiresAt: Date = new Date(launchedAt);
            expiresAt.setHours(expiresAt.getHours() + SessionService.EXPIRATION_HOURS);

            const updated: SessionWithParticipants = await this.prisma.session.update({
                where: { id: session.id },
                data: {
                    status: SessionStatus.launched,
                    expiresAt,
                    launchedAt,
                    /* FR-admin-business-kpis (Launched Sessions Drill-Down) : photo du groupe au lancement. */
                    launchMembers: {
                        create: buildLaunchMembers(session.participants, session.creatorUserId, tokensByUser),
                    },
                },
                include: { participants: true },
            });

            await this.redisService.setSessionExpiration(session.id, SessionService.EXPIRATION_SECONDS);

            const message: string = `Session with code ${code} launched in ${Date.now() - start}ms, expires at ${updated.expiresAt.toISOString()}`;
            this.logger.log(message, this.SERVICE_NAME);
            this.liveMetrics.recordLifecycle('launched');
            return { message, data: updated };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error launching session with code ${code}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async join(code: string, joinSessionDto: JoinSessionDto, userId: string): Promise<IResponse<SessionWithParticipants>> {
        try {
            const start: number = Date.now();
            const session: SessionWithParticipants = await this._findSession(code);

            const existingParticipant: SessionParticipant | undefined = session.participants.find(p => p.userId === userId);

            /* FR-session-lobby-modal: un ancien participant peut revenir dans une session lancée. */
            if (
                session.status === SessionStatus.launched &&
                !existingParticipant &&
                !(await this.redisService.isFormerParticipant(code, userId))
            ) {
                const message: string = `Session with code ${code} is already launched and user ${userId} is not a participant`;
                this.logger.warn(message, this.SERVICE_NAME);
                throw new ForbiddenException(message);
            }

            const newStatus: ParticipantStatus = session.creatorUserId === userId ? ParticipantStatus.gameMaster : ParticipantStatus.connected;

            if (existingParticipant) {
                await this.prisma.sessionParticipant.update({
                    where: { id: existingParticipant.id },
                    data: {
                        status: newStatus,
                        characterId: joinSessionDto.characterId ?? existingParticipant.characterId,
                    },
                });
            } else {
                await this.prisma.sessionParticipant.create({
                    data: {
                        sessionId: session.id,
                        userId,
                        characterId: joinSessionDto.characterId,
                        status: newStatus,
                    },
                });
            }

            const updated: SessionWithParticipants = await this._findSession(code);
            const message: string = `User ${userId} joined session with code ${code} in ${Date.now() - start}ms`;
            this.logger.log(message, this.SERVICE_NAME);
            this.liveMetrics.recordLifecycle('joined');
            return { message, data: updated };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error joining session with code ${code} for user ${userId}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async leave(
        code: string,
        userId: string,
    ): Promise<IResponse<SessionWithParticipants> & { tokensByUser?: Record<string, number> }> {
        try {
            const start: number = Date.now();
            const session: SessionWithParticipants = await this._findSession(code);

            const participant: SessionParticipant | undefined = session.participants.find(p => p.userId === userId);

            if (!participant) {
                const message: string = `User ${userId} is not a participant of session with code ${code}`;
                this.logger.debug(message, this.SERVICE_NAME);
                throw new BadRequestException(message);
            }

            /* FR-session-lobby-wheel-deposit */
            let tokensByUser: Record<string, number> | undefined;
            if (session.status === SessionStatus.activated) {
                await this.redisService.clearUserTokens(code, userId);
            }

            await this.prisma.sessionParticipant.delete({
                where: { id: participant.id },
            });

            /* FR-session-lobby-modal: autorise le retour jusqu'à l'expiration de la session lancée. */
            if (session.status === SessionStatus.launched && session.expiresAt) {
                const ttlSeconds = Math.floor((new Date(session.expiresAt).getTime() - Date.now()) / 1000);
                await this.redisService.addFormerParticipant(code, userId, ttlSeconds);
            }

            const updated: SessionWithParticipants = await this._findSession(code);

            if (session.status === SessionStatus.activated) {
                const clamped = await this.redisService.clampTokensToMax(
                    code,
                    updated.participants.length,
                );
                tokensByUser = clamped.tokens;
            }

            const message: string = `User ${userId} left session with code ${code} in ${Date.now() - start}ms`;
            this.logger.log(message, this.SERVICE_NAME);
            this.liveMetrics.recordLifecycle('left');
            return tokensByUser !== undefined
                ? { message, data: updated, tokensByUser }
                : { message, data: updated };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error leaving session with code ${code} for user ${userId}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async close(code: string, userId: string): Promise<IResponse<SessionWithParticipants>> {
        try {
            const start: number = Date.now();
            const session: SessionWithParticipants = await this._findSession(code);

            if (session.creatorUserId !== userId) {
                const message: string = `User ${userId} is not the creator of session with code ${code}, cannot close`;
                this.logger.warn(message, this.SERVICE_NAME);
                throw new ForbiddenException(message);
            }

            await this.redisService.clearSessionExpiration(session.id);

            const updated: SessionWithParticipants = await this.prisma.session.update({
                where: { id: session.id },
                data: { status: SessionStatus.closed, deletedAt: new Date() },
                include: { participants: true },
            });

            const message: string = `Session with code ${code} closed in ${Date.now() - start}ms`;
            this.logger.log(message, this.SERVICE_NAME);
            this.liveMetrics.recordLifecycle('closed');
            return { message, data: updated };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error closing session with code ${code} for user ${userId}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async disconnectParticipant(sessionId: string, userId: string): Promise<void> {
        try {
            const session = await this._findSessionById(sessionId);
            if (!session) return;

            const participant: SessionParticipant | undefined = session.participants.find(p => p.userId === userId);
            if (!participant) return;

            await this.prisma.sessionParticipant.update({
                where: { id: participant.id },
                data: { status: ParticipantStatus.disconnected },
            });

        } catch (error: any) {
            this.logger.error(`Error disconnecting participant ${userId} from session ${sessionId}: ${error.message}`, null, this.SERVICE_NAME);
        }
    }

    async changeCharacter(code: string, characterId: string, userId: string): Promise<IResponse<SessionWithParticipants>> {
        try {
            const start: number = Date.now();
            const session: SessionWithParticipants = await this._findSession(code);

            const participant: SessionParticipant | undefined = session.participants.find(p => p.userId === userId);

            if (!participant) {
                const message: string = `User ${userId} is not a participant of session with code ${code}`;
                this.logger.debug(message, this.SERVICE_NAME);
                throw new NotFoundException(message);
            }

            await this.prisma.sessionParticipant.update({
                where: { id: participant.id },
                data: { characterId },
            });

            const updated: SessionWithParticipants = await this._findSession(code);
            const message: string = `User ${userId} changed character to ${characterId} in session with code ${code} in ${Date.now() - start}ms`;
            this.logger.log(message, this.SERVICE_NAME);
            return { message, data: updated };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error changing character in session with code ${code} for user ${userId}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    /**
     * Vérifie qu'un utilisateur authentifié peut lire ou faire éditer (MJ) un personnage
     * via une session active — utilisé par le service Adventure (API-to-API avec JWT utilisateur).
     */
    async validateCharacterAccessForAdventure(
        code: string,
        userId: string,
        characterId: string,
        mode: 'roster-read' | 'gm-edit',
        linkedPlayerId?: string,
    ): Promise<IResponse<{ ok: true }>> {
        try {
            const session = await this._findSession(code);
            const me = session.participants.find((p) => p.userId === userId);
            if (!me) {
                throw new ForbiddenException('User is not a session participant');
            }

            const cid = characterId.trim();
            const inRoster = session.participants.some((p) => p.characterId === cid);
            if (inRoster) {
                if (mode === 'roster-read') {
                    return { message: 'Access granted', data: { ok: true } };
                }

                if (me.status !== ParticipantStatus.gameMaster) {
                    throw new ForbiddenException('Only the game master can edit this character in session');
                }

                const heldByPlayer = session.participants.some(
                    (p) => p.status !== ParticipantStatus.gameMaster && p.characterId === cid,
                );
                if (!heldByPlayer) {
                    throw new ForbiddenException('Character is not assigned to a player in this session');
                }

                return { message: 'Access granted', data: { ok: true } };
            }

            const linkedId = linkedPlayerId?.trim();
            if (linkedId && this.isAssignedNonGmCharacter(session, linkedId)) {
                if (mode === 'roster-read') {
                    return { message: 'Access granted', data: { ok: true } };
                }
                if (me.status === ParticipantStatus.gameMaster) {
                    return { message: 'Access granted', data: { ok: true } };
                }
                throw new ForbiddenException('Only the game master can edit this character in session');
            }

            throw new ForbiddenException('Character is not part of this session roster');
        } catch (error: unknown) {
            if (error instanceof HttpException) {
                throw error;
            }
            const message = `Error validating character access for session ${code}: ${(error as Error).message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    /**
     * GM-only: every playerId must be a Player character assigned on the session roster.
     * Includes a MJ who chose a PJ (creator join) — still not a wheel seat / companion participant.
     * @see FR-session-player-companion-combatants
     */
    async validateCompanionLookupForAdventure(
        code: string,
        userId: string,
        playerIds: string[],
    ): Promise<IResponse<{ ok: true }>> {
        try {
            const session = await this._findSession(code);
            const me = session.participants.find((p) => p.userId === userId);
            if (!me) {
                throw new ForbiddenException('User is not a session participant');
            }
            if (me.status !== ParticipantStatus.gameMaster) {
                throw new ForbiddenException('Only the game master can list player companions in session');
            }

            for (const rawId of playerIds) {
                const playerId = rawId.trim();
                if (!playerId || !this.isAssignedSessionPlayerCharacter(session, playerId)) {
                    throw new ForbiddenException('Player is not an assigned session character');
                }
            }

            return { message: 'Access granted', data: { ok: true } };
        } catch (error: unknown) {
            if (error instanceof HttpException) {
                throw error;
            }
            const message = `Error validating companion lookup for session ${code}: ${(error as Error).message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    private normalizeSessionCharacterId(value: string | null | undefined): string | null {
        if (value == null) return null;
        const trimmed = String(value).trim();
        return trimmed.length > 0 ? trimmed : null;
    }

    /**
     * Autorise la diffusion WS `session:character-sheet-updated` (émetteur exclu par le gateway).
     * @see FR-session-player-companion-combatants — PNJ liés hors `participant.characterId`
     */
    canBroadcastCharacterSheetUpdate(
        session: SessionWithParticipants,
        userId: string,
        characterId: string,
        linkedPlayerId?: string,
    ): { ok: true } | { ok: false; reason: string } {
        const me = session.participants.find((participant) => participant.userId === userId);
        if (!me) {
            return { ok: false, reason: 'Not a session participant' };
        }

        const cid = this.normalizeSessionCharacterId(characterId);
        if (!cid) {
            return { ok: false, reason: 'Missing characterId' };
        }

        if (me.status === ParticipantStatus.gameMaster) {
            return { ok: true };
        }

        const myCharacterId = this.normalizeSessionCharacterId(me.characterId);
        if (myCharacterId && myCharacterId === cid) {
            return { ok: true };
        }

        const linkedId = this.normalizeSessionCharacterId(linkedPlayerId);
        if (
            linkedId &&
            myCharacterId &&
            linkedId === myCharacterId &&
            this.isAssignedNonGmCharacter(session, linkedId)
        ) {
            return { ok: true };
        }

        return { ok: false, reason: 'Character is not on this session roster' };
    }

    private isAssignedNonGmCharacter(
        session: { participants: Array<{ status: ParticipantStatus; characterId?: string | null }> },
        characterId: string,
    ): boolean {
        const target = this.normalizeSessionCharacterId(characterId);
        if (!target) return false;
        return session.participants.some(
            (participant) =>
                participant.status !== ParticipantStatus.gameMaster &&
                this.normalizeSessionCharacterId(participant.characterId) === target,
        );
    }

    /** PJ présent sur le roster (joueur connecté ou MJ avec un personnage choisi). */
    private isAssignedSessionPlayerCharacter(
        session: { participants: Array<{ status: ParticipantStatus; characterId?: string | null }> },
        characterId: string,
    ): boolean {
        const target = this.normalizeSessionCharacterId(characterId);
        if (!target) return false;
        return session.participants.some(
            (participant) => this.normalizeSessionCharacterId(participant.characterId) === target,
        );
    }

    /**
     * Vérifie qu'un utilisateur authentifié est participant de la session ET que
     * targetUserId est le MJ (creatorUserId) de cette session.
     * Utilisé par le service media pour : PP du MJ et avatars PNJ du MJ.
     * @see FR-media-avatars
     */
    async validateGmOwnership(
        code: string,
        requesterId: string,
        targetUserId: string,
    ): Promise<IResponse<{ ok: true }>> {
        try {
            const session = await this._findSession(code);

            const isParticipant = session.participants.some((p) => p.userId === requesterId);
            if (!isParticipant) {
                throw new ForbiddenException('User is not a session participant');
            }

            if (session.creatorUserId !== targetUserId) {
                throw new ForbiddenException('Target user is not the game master of this session');
            }

            return { message: 'Access granted', data: { ok: true } };
        } catch (error: unknown) {
            if (error instanceof HttpException) {
                throw error;
            }
            const message = `Error validating GM ownership for session ${code}: ${(error as Error).message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    /**
     * Vérifie qu'un utilisateur authentifié est participant de la session ET que
     * targetUserId est également participant (ou MJ) de cette même session.
     * Utilisé par le service adventure pour la lecture de profil public d'un
     * autre utilisateur (nom, avatar) — relation = co-participation à une session active.
     * @see FR-user-public-profile-read-access
     */
    async validateCoParticipant(
        code: string,
        requesterId: string,
        targetUserId: string,
    ): Promise<IResponse<{ ok: true }>> {
        try {
            const session = await this._findSession(code);

            const isParticipant = (userId: string) =>
                session.creatorUserId === userId || session.participants.some((p) => p.userId === userId);

            if (!isParticipant(requesterId)) {
                throw new ForbiddenException('User is not a session participant');
            }

            if (!isParticipant(targetUserId)) {
                throw new ForbiddenException('Target user is not a participant of this session');
            }

            return { message: 'Access granted', data: { ok: true } };
        } catch (error: unknown) {
            if (error instanceof HttpException) {
                throw error;
            }
            const message = `Error validating co-participation for session ${code}: ${(error as Error).message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    async findParticipants(code: string): Promise<IResponse<SessionParticipantsDetails>> {
        try {
            const start: number = Date.now();
            const session = await this.prisma.session.findFirst({
                where: { code },
                include: { participants: true },
            });

            if (!session) {
                const message: string = `Session with code ${code} not found`;
                this.logger.debug(message, this.SERVICE_NAME);
                throw new NotFoundException(message);
            }

            const result: SessionParticipantsDetails = {
                author: {
                    userId: session.creatorUserId,
                    campaignId: session.creatorCampaignId,
                },
                participants: session.participants,
            };

            const message: string = `Found ${result.participants.length} participant(s) for session with code ${code} in ${Date.now() - start}ms`;
            this.logger.debug(message, this.SERVICE_NAME);
            return { message, data: result };
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            const message: string = `Error retrieving participants for session with code ${code}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }

    /**
     * Après un redémarrage, plus aucun WS n'est vivant. On ne touche pas
     * `gameMaster` : c'est un rôle (droits MJ), pas une présence.
     */
    async markConnectedParticipantsDisconnected(): Promise<number> {
        const result = await this.prisma.sessionParticipant.updateMany({
            where: {
                status: ParticipantStatus.connected,
                session: {
                    deletedAt: null,
                    status: { in: [SessionStatus.activated, SessionStatus.launched] },
                },
            },
            data: { status: ParticipantStatus.disconnected },
        });
        if (result.count > 0) {
            this.logger.log(
                `Marked ${result.count} connected participant(s) disconnected after restart.`,
                this.SERVICE_NAME,
            );
            void this.liveMetrics.refreshLive();
        }
        return result.count;
    }

    /**
     * Ferme les tables dont le TTL Postgres est dépassé (Redis a pu rater
     * l'event) et les lobbies sans activité depuis EXPIRATION_HOURS.
     */
    async sweepStaleSessions(): Promise<number> {
        try {
            const now = new Date();
            const lobbySince = new Date(
                now.getTime() - SessionService.EXPIRATION_HOURS * 60 * 60 * 1000,
            );

            const launchedExpired = await this.prisma.session.findMany({
                where: {
                    deletedAt: null,
                    status: SessionStatus.launched,
                    expiresAt: { lte: now },
                },
                select: { id: true },
            });

            const staleLobbies = await this.prisma.session.findMany({
                where: {
                    deletedAt: null,
                    status: SessionStatus.activated,
                    createdAt: { lte: lobbySince },
                    updatedAt: { lte: lobbySince },
                    participants: { none: { joinedAt: { gt: lobbySince } } },
                },
                select: { id: true },
            });

            const ids = [...new Set([
                ...launchedExpired.map((s) => s.id),
                ...staleLobbies.map((s) => s.id),
            ])];

            for (const id of ids) {
                await this.expireSession(id);
            }

            if (ids.length > 0) {
                this.logger.log(
                    `Swept ${ids.length} stale session(s).`,
                    this.SERVICE_NAME,
                );
            }
            return ids.length;
        } catch (error: any) {
            this.logger.error(
                `Error sweeping stale sessions: ${error.message}`,
                null,
                this.SERVICE_NAME,
            );
            return 0;
        }
    }

    /**
     * Appelé par Redis keyspace notification quand le TTL expire.
     * Ferme la session et retourne les IDs des participants pour éviction WS.
     */
    async expireSession(id: string): Promise<string[]> {
        try {
            const session: SessionWithParticipants | null = await this.prisma.session.findFirst({
                where: { id, deletedAt: null },
                include: { participants: true },
            });

            if (!session) {
                this.logger.debug(`Session #${id} already processed or deleted.`, this.SERVICE_NAME);
                return [];
            }

            const updatedSession: SessionWithParticipants = await this.prisma.session.update({
                where: { id },
                data: {
                    status: SessionStatus.closed,
                    deletedAt: new Date(),
                },
                include: { participants: true },
            });

            this.logger.log(`Session #${id} expired and closed.`, this.SERVICE_NAME);
            this.liveMetrics.recordLifecycle('expired');

            return updatedSession.participants.map((p: SessionParticipant) => p.userId);
        } catch (error: any) {
            const message: string = `Error expiring session #${id}: ${error.message}`;
            this.logger.error(message, null, this.SERVICE_NAME);
            throw new InternalServerErrorException(message);
        }
    }
}
