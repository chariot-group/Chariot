import { Test, TestingModule } from '@nestjs/testing';
import {
    InternalServerErrorException,
    NotFoundException,
    GoneException,
    ForbiddenException,
    BadRequestException,
} from '@nestjs/common';
import { ParticipantStatus, SessionStatus } from '@prisma/client';
import { SessionService } from '@/resources/session/session.service';
import { PrismaService } from '@/prisma/prisma.service';
import { RedisService } from '@/redis/redis.service';
import { SessionLiveMetrics } from '@/metrics/session-live.metrics';

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeSession(overrides: Record<string, any> = {}) {
    return {
        id: 'sess-uuid-1',
        code: 'CODE123',
        creatorUserId: 'user-uuid-1',
        creatorCampaignId: 'camp-uuid-1',
        status: SessionStatus.activated,
        deletedAt: null,
        expiresAt: null,
        launchedAt: null,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        participants: [],
        ...overrides,
    };
}

function makeParticipant(overrides: Record<string, any> = {}) {
    return {
        id: 'part-uuid-1',
        sessionId: 'sess-uuid-1',
        userId: 'user-uuid-2',
        characterId: 'char-uuid-1',
        createdAt: new Date('2024-01-01'),
        ...overrides,
    };
}

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockPrismaSession = {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
};

const mockPrismaParticipant = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    upsert: jest.fn(),
};

const mockLiveMetrics = {
    recordLifecycle: jest.fn(),
    recordWs: jest.fn(),
    refreshLive: jest.fn(),
};

const mockRedis = {
    setSessionExpiration: jest.fn(),
    clearSessionExpiration: jest.fn(),
    onSessionExpired: jest.fn(),
    clearUserTokens: jest.fn().mockResolvedValue({ tokens: {}, released: 0 }),
    clampTokensToMax: jest.fn().mockImplementation(async (_code: string, maxSlots: number) => ({
        tokens: {},
        released: 0,
        maxSlots,
    })),
    getTokens: jest.fn().mockResolvedValue({}),
    addFormerParticipant: jest.fn(),
    isFormerParticipant: jest.fn().mockResolvedValue(false),
};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('SessionService', () => {
    let service: SessionService;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                SessionService,
                {
                    provide: PrismaService,
                    useValue: {
                        session: mockPrismaSession,
                        sessionParticipant: mockPrismaParticipant,
                        $transaction: jest.fn(async (fn: (tx: unknown) => Promise<unknown>) =>
                            fn({
                                session: mockPrismaSession,
                                sessionParticipant: mockPrismaParticipant,
                            }),
                        ),
                    },
                },
                {
                    provide: RedisService,
                    useValue: mockRedis,
                },
                {
                    provide: SessionLiveMetrics,
                    useValue: mockLiveMetrics,
                },
            ],
        }).compile();

        service = module.get<SessionService>(SessionService);
    });

    // ── create ────────────────────────────────────────────────────────────────

    describe('create', () => {
        it('should create and return a wrapped session response', async () => {
            const session = makeSession();
            mockPrismaSession.findFirst.mockResolvedValueOnce(null); // unique code check
            mockPrismaSession.create.mockResolvedValue(session);

            const result = await service.create({ campaignId: 'camp-uuid-1' }, 'user-uuid-1');

            expect(result.data).toBe(session);
            expect(result.message).toContain('Session #sess-uuid-1 created');
            expect(mockPrismaSession.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        creatorUserId: 'user-uuid-1',
                        creatorCampaignId: 'camp-uuid-1',
                        status: SessionStatus.activated,
                    }),
                    include: { participants: true },
                }),
            );
        });

        it('should throw InternalServerErrorException when prisma fails', async () => {
            mockPrismaSession.findFirst.mockResolvedValueOnce(null);
            mockPrismaSession.create.mockRejectedValue(new Error('DB error'));

            await expect(service.create({ campaignId: 'camp-1' }, 'user-1')).rejects.toThrow(
                InternalServerErrorException,
            );
        });

        it('should rejoin an existing activated lobby even without expiresAt', async () => {
            const gm = makeParticipant({
                userId: 'user-uuid-1',
                status: ParticipantStatus.gameMaster,
            });
            const existing = makeSession({
                status: SessionStatus.activated,
                expiresAt: null,
                participants: [gm],
            });
            mockPrismaSession.findFirst
                .mockResolvedValueOnce(existing)
                .mockResolvedValueOnce(existing);
            mockPrismaParticipant.update.mockResolvedValue(gm);

            const result = await service.create({ campaignId: 'camp-uuid-1' }, 'user-uuid-1');

            expect(result.data).toBe(existing);
            expect(result.message).toContain('rejoined');
            expect(mockPrismaSession.create).not.toHaveBeenCalled();
            expect(mockPrismaSession.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        creatorUserId: 'user-uuid-1',
                        creatorCampaignId: 'camp-uuid-1',
                        OR: [
                            { expiresAt: { gt: expect.any(Date) } },
                            {
                                expiresAt: null,
                                status: SessionStatus.activated,
                            },
                        ],
                    }),
                }),
            );
        });

        it('rejoins the same session when two creates race on the participant row', async () => {
            const gm = makeParticipant({
                userId: 'user-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: null,
            });
            const withoutGm = makeSession({ participants: [] });
            const withGm = makeSession({ participants: [gm] });
            let participantInserted = false;

            mockPrismaSession.findFirst.mockImplementation(async (query: { where?: { id?: string } }) => {
                if (query?.where?.id) {
                    return withGm;
                }
                return participantInserted ? withGm : withoutGm;
            });
            mockPrismaParticipant.create.mockImplementation(async () => {
                if (participantInserted) {
                    const error = new Error('Unique constraint failed on session_participants_session_id_user_id_key');
                    (error as { code?: string }).code = 'P2002';
                    throw error;
                }
                participantInserted = true;
                return gm;
            });
            mockPrismaParticipant.update.mockResolvedValue(gm);

            const [first, second] = await Promise.all([
                service.create({ campaignId: 'camp-uuid-1' }, 'user-uuid-1'),
                service.create({ campaignId: 'camp-uuid-1' }, 'user-uuid-1'),
            ]);

            expect(first.message).toContain('rejoined');
            expect(second.message).toContain('rejoined');
            expect(first.data).toBe(withGm);
            expect(second.data).toBe(withGm);
            expect(mockPrismaSession.create).not.toHaveBeenCalled();
        });

        it('recreates the game master when the participant disappears before update', async () => {
            const gm = makeParticipant({
                userId: 'user-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: null,
            });
            const withGm = makeSession({ participants: [gm] });
            const withoutGm = makeSession({ participants: [] });
            const rejoined = makeSession({ participants: [gm] });
            const missing = new Error(
                'An operation failed because it depends on one or more records that were required but not found',
            );
            (missing as { code?: string }).code = 'P2025';

            let lookup = 0;
            mockPrismaSession.findFirst.mockImplementation(async (query: { where?: { id?: string } }) => {
                if (query?.where?.id) {
                    return rejoined;
                }
                lookup += 1;
                return lookup === 1 ? withGm : withoutGm;
            });
            mockPrismaParticipant.update.mockRejectedValueOnce(missing);
            mockPrismaParticipant.create.mockResolvedValue(gm);

            const result = await service.create({ campaignId: 'camp-uuid-1' }, 'user-uuid-1');

            expect(result.message).toContain('rejoined');
            expect(result.data).toBe(rejoined);
            expect(mockPrismaParticipant.create).toHaveBeenCalledWith({
                data: {
                    sessionId: 'sess-uuid-1',
                    userId: 'user-uuid-1',
                    characterId: null,
                    status: ParticipantStatus.gameMaster,
                },
            });
            expect(mockPrismaSession.create).not.toHaveBeenCalled();
        });
    });

    // ── findOne ───────────────────────────────────────────────────────────────

    describe('findOne', () => {
        it('should return a wrapped session response when found and active', async () => {
            const session = makeSession();
            mockPrismaSession.findFirst.mockResolvedValue(session);

            const result = await service.findOne('CODE123');

            expect(result.data).toBe(session);
            expect(result.message).toContain('CODE123 found');
            expect(mockPrismaSession.findFirst).toHaveBeenCalledWith({
                where: { code: 'CODE123' },
                include: { participants: true },
            });
        });

        it('should throw NotFoundException when session is null', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(service.findOne('CODE123')).rejects.toThrow(NotFoundException);
        });

        it('should throw GoneException when session is deleted', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ deletedAt: new Date() }));

            await expect(service.findOne('CODE123')).rejects.toThrow(GoneException);
        });

        it('should throw GoneException when session is closed', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ status: SessionStatus.closed }),
            );

            await expect(service.findOne('CODE123')).rejects.toThrow(GoneException);
        });

        it('should close and reject a launched session past expiresAt', async () => {
            const expired = makeSession({
                status: SessionStatus.launched,
                expiresAt: new Date('2020-01-01T00:00:00Z'),
                participants: [makeParticipant()],
            });
            mockPrismaSession.findFirst.mockResolvedValue(expired);
            mockPrismaSession.update.mockResolvedValue({
                ...expired,
                status: SessionStatus.closed,
                deletedAt: new Date(),
            });

            await expect(service.findOne('CODE123')).rejects.toThrow(ForbiddenException);
            expect(mockPrismaSession.update).toHaveBeenCalledWith({
                where: { id: 'sess-uuid-1' },
                data: {
                    status: SessionStatus.closed,
                    deletedAt: expect.any(Date),
                },
                include: { participants: true },
            });
        });

        it('should throw InternalServerErrorException on prisma error', async () => {
            mockPrismaSession.findFirst.mockRejectedValue(new Error('DB error'));

            await expect(service.findOne('CODE123')).rejects.toThrow(InternalServerErrorException);
        });
    });

    // ── findAllByUser ─────────────────────────────────────────────────────────

    describe('findAllByUser', () => {
        it('should return a wrapped sessions list response', async () => {
            const sessions = [makeSession()];
            mockPrismaSession.findMany.mockResolvedValue(sessions);

            const result = await service.findAllByUser('user-uuid-1');

            expect(result.data).toBe(sessions);
            expect(result.message).toContain('Found 1 session(s)');
            expect(mockPrismaSession.findMany).toHaveBeenCalledWith({
                where: {
                    deletedAt: null,
                    OR: [
                        { creatorUserId: 'user-uuid-1' },
                        { participants: { some: { userId: 'user-uuid-1' } } },
                    ],
                },
                include: { participants: true },
                orderBy: { createdAt: 'desc' },
            });
        });

        it('should throw InternalServerErrorException on synchronous prisma error', async () => {
            mockPrismaSession.findMany.mockImplementation(() => {
                throw new Error('sync DB error');
            });

            await expect(service.findAllByUser('user-1')).rejects.toThrow(InternalServerErrorException);
        });
    });

    // ── launch ────────────────────────────────────────────────────────────────

    describe('launch', () => {
        it('should launch the session and set Redis expiration', async () => {
            const session = makeSession({ creatorUserId: 'user-uuid-1' });
            const launched = makeSession({ status: SessionStatus.launched, expiresAt: new Date() });
            mockPrismaSession.findFirst.mockResolvedValue(session);
            mockPrismaSession.update.mockResolvedValue(launched);
            mockRedis.setSessionExpiration.mockResolvedValue(undefined);
            mockRedis.getTokens.mockResolvedValue({});

            const result = await service.launch('CODE123', 'user-uuid-1');

            expect(result.data).toBe(launched);
            expect(result.message).toContain('CODE123 launched');
            expect(mockPrismaSession.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: 'sess-uuid-1' },
                    data: expect.objectContaining({
                        status: SessionStatus.launched,
                        launchedAt: expect.any(Date),
                    }),
                }),
            );
            expect(mockRedis.setSessionExpiration).toHaveBeenCalledWith('sess-uuid-1', 28800);
        });

        it('nominal FR-admin-business-kpis: launch stores the roster snapshot with deposited wheels', async () => {
            const joinedAt = new Date('2024-01-01T10:00:00.000Z');
            const participants = [
                makeParticipant({ id: 'part-1', userId: 'user-uuid-1', characterId: null, joinedAt }),
                makeParticipant({ id: 'part-2', userId: 'user-uuid-2', characterId: 'char-uuid-9', joinedAt }),
            ];
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'user-uuid-1', participants }),
            );
            mockPrismaSession.update.mockResolvedValue(makeSession({ status: SessionStatus.launched, expiresAt: new Date() }));
            mockRedis.getTokens.mockResolvedValue({ 'user-uuid-1': 2 });

            await service.launch('CODE123', 'user-uuid-1');

            expect(mockPrismaSession.update.mock.calls[0][0].data.launchMembers).toEqual({
                create: [
                    { userId: 'user-uuid-1', role: 'gameMaster', characterId: null, wheelsDeposited: 2, joinedAt },
                    { userId: 'user-uuid-2', role: 'player', characterId: 'char-uuid-9', wheelsDeposited: 0, joinedAt },
                ],
            });
        });

        it('guard FR-session-lobby-wheel-deposit: rejects launch when deposited !== quota', async () => {
            const participants = [
                makeParticipant({ id: 'part-1', userId: 'user-uuid-1' }),
                makeParticipant({ id: 'part-2', userId: 'user-uuid-2' }),
            ];
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'user-uuid-1', participants }),
            );
            mockRedis.getTokens.mockResolvedValue({ 'user-uuid-1': 3 });

            await expect(service.launch('CODE123', 'user-uuid-1')).rejects.toThrow(BadRequestException);
            expect(mockPrismaSession.update).not.toHaveBeenCalled();
        });

        it('should throw NotFoundException when session does not exist', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(service.launch('CODE123', 'user-uuid-1')).rejects.toThrow(NotFoundException);
        });

        it('should throw ForbiddenException when user is not the creator', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'other-user' }),
            );

            await expect(service.launch('CODE123', 'user-uuid-1')).rejects.toThrow(ForbiddenException);
        });

        it('should throw BadRequestException when session is not activated', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'user-uuid-1', status: SessionStatus.launched }),
            );

            await expect(service.launch('CODE123', 'user-uuid-1')).rejects.toThrow(BadRequestException);
        });

        it('should throw InternalServerErrorException when prisma update fails', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'user-uuid-1' }),
            );
            mockRedis.getTokens.mockResolvedValue({});
            mockPrismaSession.update.mockRejectedValue(new Error('DB error'));

            await expect(service.launch('CODE123', 'user-uuid-1')).rejects.toThrow(
                InternalServerErrorException,
            );
        });
    });

    // ── join ──────────────────────────────────────────────────────────────────

    describe('join', () => {
        it('should add the user to the session and return a wrapped response', async () => {
            const session = makeSession({ participants: [] });
            const updated = makeSession({ participants: [makeParticipant({ userId: 'user-uuid-2' })] });
            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.create.mockResolvedValue({});

            const result = await service.join('CODE123', { characterId: 'char-1' }, 'user-uuid-2');

            expect(result.data).toBe(updated);
            expect(result.message).toContain('user-uuid-2 joined');
            expect(mockPrismaParticipant.create).toHaveBeenCalledWith({
                data: {
                    sessionId: 'sess-uuid-1',
                    userId: 'user-uuid-2',
                    characterId: 'char-1',
                    status: ParticipantStatus.connected,
                },
            });
        });

        it('should throw NotFoundException when session does not exist', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(service.join('CODE123', { characterId: 'char-1' }, 'user-1')).rejects.toThrow(
                NotFoundException,
            );
        });

        it('should throw GoneException when session is deleted', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ deletedAt: new Date() }));

            await expect(service.join('CODE123', { characterId: 'char-1' }, 'user-1')).rejects.toThrow(
                GoneException,
            );
        });

        it('should throw ForbiddenException when session is launched and user is not a participant', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ status: SessionStatus.launched, participants: [] }));

            await expect(service.join('CODE123', { characterId: 'char-1' }, 'user-uuid-2')).rejects.toThrow(
                ForbiddenException,
            );
        });

        it('edge FR-session-lobby-modal: former participant can rejoin a launched session', async () => {
            const session = makeSession({ status: SessionStatus.launched, participants: [] });
            const updated = makeSession({
                status: SessionStatus.launched,
                participants: [makeParticipant({ userId: 'user-uuid-2' })],
            });
            mockPrismaSession.findFirst.mockResolvedValueOnce(session).mockResolvedValueOnce(updated);
            mockPrismaParticipant.create.mockResolvedValue({});
            mockRedis.isFormerParticipant.mockResolvedValueOnce(true);

            const result = await service.join('CODE123', { characterId: 'char-1' }, 'user-uuid-2');

            expect(mockRedis.isFormerParticipant).toHaveBeenCalledWith('CODE123', 'user-uuid-2');
            expect(mockPrismaParticipant.create).toHaveBeenCalled();
            expect(result.data).toBe(updated);
        });

        it('should allow reconnection when session is launched and user is already a participant', async () => {
            const existingParticipant = makeParticipant({ userId: 'user-uuid-2' });
            const session = makeSession({ status: SessionStatus.launched, participants: [existingParticipant] });
            const updated = makeSession({ status: SessionStatus.launched, participants: [existingParticipant] });
            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.upsert.mockResolvedValue({});
            const result = await service.join('CODE123', { characterId: 'char-1' }, 'user-uuid-2');

            expect(result.data).toBe(updated);
        });

        it('should reconnect user and return updated session when user is already in session', async () => {
            const existingParticipant = makeParticipant({ userId: 'user-uuid-2' });
            const session = makeSession({ participants: [existingParticipant] });
            const updated = makeSession({ participants: [existingParticipant] });
            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.update.mockResolvedValue({});

            const result = await service.join('CODE123', { characterId: 'char-1' }, 'user-uuid-2');

            expect(result.data).toBe(updated);
            expect(mockPrismaParticipant.update).toHaveBeenCalled();
        });

        it('should throw InternalServerErrorException when participant create fails', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants: [] }));
            mockPrismaParticipant.create.mockRejectedValue(new Error('DB error'));

            await expect(
                service.join('CODE123', { characterId: 'char-1' }, 'user-uuid-2'),
            ).rejects.toThrow(InternalServerErrorException);
        });
    });

    // ── leave ─────────────────────────────────────────────────────────────────

    describe('leave', () => {
        it('should remove participant and return a wrapped response (others remain)', async () => {
            const participant1 = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const participant2 = makeParticipant({ id: 'part-2', userId: 'user-uuid-2' });
            const session = makeSession({ participants: [participant1, participant2] });
            const updated = makeSession({ participants: [participant2] });

            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.delete.mockResolvedValue({});
            mockRedis.clearUserTokens.mockResolvedValue({
                tokens: { 'user-uuid-2': 1 },
                released: 2,
            });
            mockRedis.clampTokensToMax.mockResolvedValue({
                tokens: { 'user-uuid-2': 1 },
                released: 0,
            });

            const result = await service.leave('CODE123', 'user-uuid-1');

            expect(result.data).toBe(updated);
            expect(result.message).toContain('user-uuid-1 left');
            expect(result.tokensByUser).toEqual({ 'user-uuid-2': 1 });
            expect(mockRedis.clearUserTokens).toHaveBeenCalledWith('CODE123', 'user-uuid-1');
            expect(mockRedis.clampTokensToMax).toHaveBeenCalledWith('CODE123', 1);
            expect(mockPrismaParticipant.delete).toHaveBeenCalledWith({
                where: { id: 'part-1' },
            });
        });

        it('nominal FR-session-lobby-wheel-deposit: releases reserved wheels when session is activated', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const session = makeSession({
                status: SessionStatus.activated,
                participants: [participant],
            });
            const updated = makeSession({ status: SessionStatus.activated, participants: [] });

            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.delete.mockResolvedValue({});
            mockRedis.clearUserTokens.mockResolvedValue({
                tokens: { 'other-user': 1 },
                released: 3,
            });
            mockRedis.clampTokensToMax.mockResolvedValue({
                tokens: {},
                released: 1,
            });

            const result = await service.leave('CODE123', 'user-uuid-1');

            expect(mockRedis.clearUserTokens).toHaveBeenCalledWith('CODE123', 'user-uuid-1');
            expect(mockRedis.clampTokensToMax).toHaveBeenCalledWith('CODE123', 0);
            expect(result.tokensByUser).toEqual({});
        });

        it('nominal FR-session-lobby-wheel-deposit: clamps excess after leave', async () => {
            const participant1 = makeParticipant({ id: 'part-1', userId: 'user-a' });
            const participant2 = makeParticipant({ id: 'part-2', userId: 'user-b' });
            const participant3 = makeParticipant({ id: 'part-3', userId: 'user-c' });
            const session = makeSession({
                participants: [participant1, participant2, participant3],
            });
            const updated = makeSession({ participants: [participant1, participant2] });

            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.delete.mockResolvedValue({});
            mockRedis.clearUserTokens.mockResolvedValue({
                tokens: { 'user-a': 2, 'user-b': 1 },
                released: 0,
            });
            mockRedis.clampTokensToMax.mockResolvedValue({
                tokens: { 'user-a': 1, 'user-b': 1 },
                released: 1,
            });

            const result = await service.leave('CODE123', 'user-c');

            expect(mockRedis.clampTokensToMax).toHaveBeenCalledWith('CODE123', 2);
            expect(result.tokensByUser).toEqual({ 'user-a': 1, 'user-b': 1 });
        });

        it('edge: leave with zero reserved wheels still returns tokensByUser for activated session', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const session = makeSession({ participants: [participant] });
            const updated = makeSession({ participants: [] });

            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.delete.mockResolvedValue({});
            mockRedis.clearUserTokens.mockResolvedValue({ tokens: {}, released: 0 });
            mockRedis.clampTokensToMax.mockResolvedValue({ tokens: {}, released: 0 });

            const result = await service.leave('CODE123', 'user-uuid-1');

            expect(mockRedis.clearUserTokens).toHaveBeenCalledWith('CODE123', 'user-uuid-1');
            expect(result.tokensByUser).toEqual({});
        });

        it('nominal FR-session-lobby-modal: leaving a launched session remembers the former participant', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const expiresAt = new Date(Date.now() + 3600 * 1000);
            const session = makeSession({ status: SessionStatus.launched, expiresAt, participants: [participant] });
            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(makeSession({ status: SessionStatus.launched, expiresAt, participants: [] }));
            mockPrismaParticipant.delete.mockResolvedValue({});

            await service.leave('CODE123', 'user-uuid-1');

            expect(mockRedis.addFormerParticipant).toHaveBeenCalledWith('CODE123', 'user-uuid-1', expect.any(Number));
            const ttl = mockRedis.addFormerParticipant.mock.calls[0][2];
            expect(ttl).toBeGreaterThan(3500);
            expect(ttl).toBeLessThanOrEqual(3600);
        });

        it('guard: leaving an activated session does not register a former participant', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            mockPrismaSession.findFirst
                .mockResolvedValueOnce(makeSession({ participants: [participant] }))
                .mockResolvedValueOnce(makeSession({ participants: [] }));
            mockPrismaParticipant.delete.mockResolvedValue({});

            await service.leave('CODE123', 'user-uuid-1');

            expect(mockRedis.addFormerParticipant).not.toHaveBeenCalled();
        });

        it('guard: does not release wheels when session is already launched', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const session = makeSession({
                status: SessionStatus.launched,
                participants: [participant],
            });
            const updated = makeSession({
                status: SessionStatus.launched,
                participants: [],
            });

            mockPrismaSession.findFirst
                .mockResolvedValueOnce(session)
                .mockResolvedValueOnce(updated);
            mockPrismaParticipant.delete.mockResolvedValue({});

            const result = await service.leave('CODE123', 'user-uuid-1');

            expect(mockRedis.clearUserTokens).not.toHaveBeenCalled();
            expect(mockRedis.clampTokensToMax).not.toHaveBeenCalled();
            expect(result.tokensByUser).toBeUndefined();
        });

        it('should throw NotFoundException when session does not exist', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(service.leave('CODE123', 'user-1')).rejects.toThrow(NotFoundException);
        });

        it('should throw BadRequestException when user is not a participant', async () => {
            const session = makeSession({
                participants: [makeParticipant({ userId: 'other-user' })],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(service.leave('CODE123', 'user-uuid-1')).rejects.toThrow(BadRequestException);
            expect(mockRedis.clearUserTokens).not.toHaveBeenCalled();
        });

        it('should throw InternalServerErrorException when participant delete fails', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const session = makeSession({ participants: [participant] });
            mockPrismaSession.findFirst.mockResolvedValue(session);
            mockPrismaParticipant.delete.mockRejectedValue(new Error('DB error'));

            await expect(service.leave('CODE123', 'user-uuid-1')).rejects.toThrow(
                InternalServerErrorException,
            );
        });

        it('failure: Redis clear failure surfaces as InternalServerErrorException', async () => {
            const participant = makeParticipant({ id: 'part-1', userId: 'user-uuid-1' });
            const session = makeSession({ participants: [participant] });
            mockPrismaSession.findFirst.mockResolvedValue(session);
            mockRedis.clearUserTokens.mockRejectedValue(new Error('Redis down'));

            await expect(service.leave('CODE123', 'user-uuid-1')).rejects.toThrow(
                InternalServerErrorException,
            );
            expect(mockPrismaParticipant.delete).not.toHaveBeenCalled();
        });
    });

    // ── close ─────────────────────────────────────────────────────────────────

    describe('close', () => {
        it('should close the session and return a wrapped response', async () => {
            const session = makeSession({ creatorUserId: 'user-uuid-1' });
            const closed = makeSession({
                creatorUserId: 'user-uuid-1',
                status: SessionStatus.closed,
                deletedAt: new Date(),
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);
            mockRedis.clearSessionExpiration.mockResolvedValue(undefined);
            mockPrismaSession.update.mockResolvedValue(closed);

            const result = await service.close('CODE123', 'user-uuid-1');

            expect(result.data).toBe(closed);
            expect(result.message).toContain('CODE123 closed');
            expect(mockRedis.clearSessionExpiration).toHaveBeenCalledWith('sess-uuid-1');
            expect(mockPrismaSession.update).toHaveBeenCalledWith({
                where: { id: 'sess-uuid-1' },
                data: {
                    status: SessionStatus.closed,
                    deletedAt: expect.any(Date),
                },
                include: { participants: true },
            });
        });

        it('should throw NotFoundException when session does not exist', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(service.close('CODE123', 'user-uuid-1')).rejects.toThrow(NotFoundException);
        });

        it('should throw ForbiddenException when user is not the creator', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'other-user' }),
            );

            await expect(service.close('CODE123', 'user-uuid-1')).rejects.toThrow(ForbiddenException);
        });

        it('should throw GoneException when session is already closed', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'user-uuid-1', status: SessionStatus.closed }),
            );

            await expect(service.close('CODE123', 'user-uuid-1')).rejects.toThrow(GoneException);
        });

        it('should throw InternalServerErrorException when prisma update fails', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ creatorUserId: 'user-uuid-1' }),
            );
            mockRedis.clearSessionExpiration.mockResolvedValue(undefined);
            mockPrismaSession.update.mockRejectedValue(new Error('DB error'));

            await expect(service.close('CODE123', 'user-uuid-1')).rejects.toThrow(
                InternalServerErrorException,
            );
        });
    });

    // ── findParticipants ──────────────────────────────────────────────────────

    describe('findParticipants', () => {
        it('should return a wrapped participants details response', async () => {
            const participants = [makeParticipant()];
            mockPrismaSession.findFirst.mockResolvedValue({
                creatorUserId: 'user-uuid-1',
                creatorCampaignId: 'camp-uuid-1',
                participants,
            });

            const result = await service.findParticipants('CODE123');

            expect(result.data).toEqual({
                author: { userId: 'user-uuid-1', campaignId: 'camp-uuid-1' },
                participants,
            });
            expect(result.message).toContain('Found 1 participant(s)');
            expect(mockPrismaSession.findFirst).toHaveBeenCalledWith({
                where: { code: 'CODE123' },
                include: { participants: true },
            });
        });

        it('should throw NotFoundException when session is not found', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(service.findParticipants('CODE123')).rejects.toThrow(NotFoundException);
        });

        it('should throw InternalServerErrorException on prisma error', async () => {
            mockPrismaSession.findFirst.mockRejectedValue(new Error('DB error'));

            await expect(service.findParticipants('CODE123')).rejects.toThrow(
                InternalServerErrorException,
            );
        });
    });

    // ── validateGmOwnership ───────────────────────────────────────────────────

    describe('validateGmOwnership', () => {
        it('should return ok when requester is participant and targetUserId is the GM', async () => {
            const participant = makeParticipant({ userId: 'user-uuid-2' });
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [participant],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            const result = await service.validateGmOwnership('CODE123', 'user-uuid-2', 'gm-uuid-1');

            expect(result.data).toEqual({ ok: true });
            expect(result.message).toBe('Access granted');
        });

        it('should return ok when the GM validates their own ownership', async () => {
            const gmParticipant = makeParticipant({ userId: 'gm-uuid-1', status: 'gameMaster' });
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [gmParticipant],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            const result = await service.validateGmOwnership('CODE123', 'gm-uuid-1', 'gm-uuid-1');

            expect(result.data).toEqual({ ok: true });
        });

        it('should throw ForbiddenException when requester is not a participant', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [makeParticipant({ userId: 'other-user' })],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(
                service.validateGmOwnership('CODE123', 'not-a-participant', 'gm-uuid-1'),
            ).rejects.toThrow(ForbiddenException);
        });

        it('should throw ForbiddenException when targetUserId is not the GM', async () => {
            const participant = makeParticipant({ userId: 'user-uuid-2' });
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [participant],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(
                service.validateGmOwnership('CODE123', 'user-uuid-2', 'some-player-uuid'),
            ).rejects.toThrow(ForbiddenException);
        });

        it('should throw NotFoundException when session does not exist', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(
                service.validateGmOwnership('BADCODE', 'user-uuid-2', 'gm-uuid-1'),
            ).rejects.toThrow(NotFoundException);
        });

        it('should throw InternalServerErrorException on unexpected prisma error', async () => {
            mockPrismaSession.findFirst.mockRejectedValue(new Error('DB failure'));

            await expect(
                service.validateGmOwnership('CODE123', 'user-uuid-2', 'gm-uuid-1'),
            ).rejects.toThrow(InternalServerErrorException);
        });
    });

    // ── validateCharacterAccess companion ─────────────────────────────────────

    describe('FR-session-player-companion-combatants', () => {
        const playerId = '507f1f77bcf86cd799439011';
        const companionId = '507f1f77bcf86cd799439099';

        it('nominal: roster-read succeeds for a companion linked to an assigned player', async () => {
            const gm = makeParticipant({
                userId: 'gm-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: null,
            });
            const player = makeParticipant({
                userId: 'user-uuid-2',
                status: ParticipantStatus.connected,
                characterId: playerId,
            });
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ participants: [gm, player] }),
            );

            const result = await service.validateCharacterAccessForAdventure(
                'CODE123',
                'gm-uuid-1',
                companionId,
                'roster-read',
                playerId,
            );

            expect(result.data).toEqual({ ok: true });
        });

        it('nominal: gm-edit succeeds for the GM on a companion NPC', async () => {
            const gm = makeParticipant({
                userId: 'gm-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: null,
            });
            const player = makeParticipant({
                userId: 'user-uuid-2',
                status: ParticipantStatus.connected,
                characterId: playerId,
            });
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ participants: [gm, player] }),
            );

            const result = await service.validateCharacterAccessForAdventure(
                'CODE123',
                'gm-uuid-1',
                companionId,
                'gm-edit',
                playerId,
            );

            expect(result.data).toEqual({ ok: true });
        });

        it('nominal: GM companion lookup succeeds for assigned player ids', async () => {
            const gm = makeParticipant({
                userId: 'gm-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: null,
            });
            const player = makeParticipant({
                userId: 'user-uuid-2',
                status: ParticipantStatus.connected,
                characterId: playerId,
            });
            mockPrismaSession.findFirst.mockResolvedValue(
                makeSession({ participants: [gm, player] }),
            );

            const result = await service.validateCompanionLookupForAdventure(
                'CODE123',
                'gm-uuid-1',
                [playerId],
            );

            expect(result.data).toEqual({ ok: true });
        });

        it('edge: companion lookup with empty player ids is allowed for the GM', async () => {
            const gm = makeParticipant({
                userId: 'gm-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: null,
            });
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants: [gm] }));

            const result = await service.validateCompanionLookupForAdventure(
                'CODE123',
                'gm-uuid-1',
                [],
            );

            expect(result.data).toEqual({ ok: true });
        });

        it('edge: GM companion lookup succeeds when the GM chose a PC on the roster', async () => {
            const gm = makeParticipant({
                userId: 'gm-uuid-1',
                status: ParticipantStatus.gameMaster,
                characterId: playerId,
            });
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants: [gm] }));

            const result = await service.validateCompanionLookupForAdventure(
                'CODE123',
                'gm-uuid-1',
                [playerId],
            );

            expect(result.data).toEqual({ ok: true });
        });

        it('failure: non-participant cannot roster-read a companion', async () => {
            const player = makeParticipant({
                userId: 'user-uuid-2',
                status: ParticipantStatus.connected,
                characterId: playerId,
            });
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants: [player] }));

            await expect(
                service.validateCharacterAccessForAdventure(
                    'CODE123',
                    'outsider',
                    companionId,
                    'roster-read',
                    playerId,
                ),
            ).rejects.toThrow(ForbiddenException);
        });

        it('failure: non-GM cannot list companions of another player', async () => {
            const player = makeParticipant({
                userId: 'user-uuid-2',
                status: ParticipantStatus.connected,
                characterId: playerId,
            });
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants: [player] }));

            await expect(
                service.validateCompanionLookupForAdventure('CODE123', 'user-uuid-2', [playerId]),
            ).rejects.toThrow(ForbiddenException);
        });

        describe('canBroadcastCharacterSheetUpdate', () => {
            const sessionWithRoster = () => {
                const gm = makeParticipant({
                    userId: 'gm-uuid-1',
                    status: ParticipantStatus.gameMaster,
                    characterId: null,
                });
                const player = makeParticipant({
                    userId: 'user-uuid-2',
                    status: ParticipantStatus.connected,
                    characterId: playerId,
                });
                return makeSession({ participants: [gm, player] });
            };

            it('nominal: GM can broadcast any character sheet update', () => {
                const session = sessionWithRoster();
                expect(
                    service.canBroadcastCharacterSheetUpdate(session, 'gm-uuid-1', companionId),
                ).toEqual({ ok: true });
            });

            it('nominal: player can broadcast their assigned PC', () => {
                const session = sessionWithRoster();
                expect(
                    service.canBroadcastCharacterSheetUpdate(session, 'user-uuid-2', playerId),
                ).toEqual({ ok: true });
            });

            it('nominal: player can broadcast their linked companion with linkedPlayerId', () => {
                const session = sessionWithRoster();
                expect(
                    service.canBroadcastCharacterSheetUpdate(
                        session,
                        'user-uuid-2',
                        companionId,
                        playerId,
                    ),
                ).toEqual({ ok: true });
            });

            it('failure: player cannot broadcast a companion without linkedPlayerId', () => {
                const session = sessionWithRoster();
                expect(
                    service.canBroadcastCharacterSheetUpdate(session, 'user-uuid-2', companionId),
                ).toEqual({ ok: false, reason: 'Character is not on this session roster' });
            });

            it('failure: player cannot broadcast another participant PC', () => {
                const session = sessionWithRoster();
                expect(
                    service.canBroadcastCharacterSheetUpdate(session, 'user-uuid-2', 'other-pc-id'),
                ).toEqual({ ok: false, reason: 'Character is not on this session roster' });
            });
        });
    });

    // ── validateCoParticipant ───────────────────────────────────────────────────
    // @see FR-user-public-profile-read-access

    describe('validateCoParticipant', () => {
        it('nominal: returns ok when requester and target are both regular participants', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [
                    makeParticipant({ userId: 'user-uuid-2' }),
                    makeParticipant({ userId: 'user-uuid-3' }),
                ],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            const result = await service.validateCoParticipant('CODE123', 'user-uuid-2', 'user-uuid-3');

            expect(result.data).toEqual({ ok: true });
            expect(result.message).toBe('Access granted');
        });

        it('edge: returns ok when the target is the game master (creatorUserId, not a participant row)', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [makeParticipant({ userId: 'user-uuid-2' })],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            const result = await service.validateCoParticipant('CODE123', 'user-uuid-2', 'gm-uuid-1');

            expect(result.data).toEqual({ ok: true });
        });

        it('edge: returns ok while a participant is disconnected (reconnect grace window)', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [
                    makeParticipant({ userId: 'user-uuid-2' }),
                    makeParticipant({ userId: 'user-uuid-3', status: ParticipantStatus.disconnected }),
                ],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            const result = await service.validateCoParticipant('CODE123', 'user-uuid-2', 'user-uuid-3');

            expect(result.data).toEqual({ ok: true });
        });

        it('race: throws ForbiddenException once the target has left the session', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [makeParticipant({ userId: 'user-uuid-2' })],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(
                service.validateCoParticipant('CODE123', 'user-uuid-2', 'user-uuid-3'),
            ).rejects.toThrow(ForbiddenException);
        });

        it('error: throws GoneException when the session is closed', async () => {
            const session = makeSession({
                status: SessionStatus.closed,
                participants: [
                    makeParticipant({ userId: 'user-uuid-2' }),
                    makeParticipant({ userId: 'user-uuid-3' }),
                ],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(
                service.validateCoParticipant('CODE123', 'user-uuid-2', 'user-uuid-3'),
            ).rejects.toThrow(GoneException);
        });

        it('error: throws ForbiddenException when requester is not a participant of this session', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [makeParticipant({ userId: 'user-uuid-2' })],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(
                service.validateCoParticipant('CODE123', 'not-a-participant', 'user-uuid-2'),
            ).rejects.toThrow(ForbiddenException);
        });

        it('error: throws ForbiddenException when target is not a participant of this session', async () => {
            const session = makeSession({
                creatorUserId: 'gm-uuid-1',
                participants: [makeParticipant({ userId: 'user-uuid-2' })],
            });
            mockPrismaSession.findFirst.mockResolvedValue(session);

            await expect(
                service.validateCoParticipant('CODE123', 'user-uuid-2', 'some-stranger'),
            ).rejects.toThrow(ForbiddenException);
        });

        it('error: throws NotFoundException when session does not exist', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            await expect(
                service.validateCoParticipant('BADCODE', 'user-uuid-2', 'user-uuid-3'),
            ).rejects.toThrow(NotFoundException);
        });

        it('error: throws InternalServerErrorException on unexpected prisma error', async () => {
            mockPrismaSession.findFirst.mockRejectedValue(new Error('DB failure'));

            await expect(
                service.validateCoParticipant('CODE123', 'user-uuid-2', 'user-uuid-3'),
            ).rejects.toThrow(InternalServerErrorException);
        });
    });

    // ── expireSession ─────────────────────────────────────────────────────────

    describe('expireSession', () => {
        it('should close the session and return participant user IDs', async () => {
            const participants = [
                makeParticipant({ userId: 'user-a' }),
                makeParticipant({ userId: 'user-b' }),
            ];
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants }));
            mockPrismaSession.update.mockResolvedValue(
                makeSession({ status: SessionStatus.closed, participants }),
            );

            const result = await service.expireSession('sess-uuid-1');

            expect(result).toEqual(['user-a', 'user-b']);
            expect(mockPrismaSession.update).toHaveBeenCalledWith({
                where: { id: 'sess-uuid-1' },
                data: {
                    status: SessionStatus.closed,
                    deletedAt: expect.any(Date),
                },
                include: { participants: true },
            });
        });

        it('should return empty array when session is not found', async () => {
            mockPrismaSession.findFirst.mockResolvedValue(null);

            const result = await service.expireSession('sess-uuid-1');

            expect(result).toEqual([]);
            expect(mockPrismaSession.update).not.toHaveBeenCalled();
        });

        it('should throw InternalServerErrorException on prisma error', async () => {
            mockPrismaSession.findFirst.mockRejectedValue(new Error('DB error'));

            await expect(service.expireSession('sess-uuid-1')).rejects.toThrow(
                InternalServerErrorException,
            );
        });
    });

    // ── sweepStaleSessions ────────────────────────────────────────────────────

    describe('sweepStaleSessions', () => {
        it('should expire launched tables past TTL and idle lobbies', async () => {
            mockPrismaSession.findMany
                .mockResolvedValueOnce([{ id: 'launched-1' }])
                .mockResolvedValueOnce([{ id: 'lobby-1' }]);
            mockPrismaSession.findFirst.mockResolvedValue(makeSession({ participants: [] }));
            mockPrismaSession.update.mockResolvedValue(
                makeSession({ status: SessionStatus.closed, participants: [] }),
            );

            const closed = await service.sweepStaleSessions();

            expect(closed).toBe(2);
            expect(mockPrismaSession.update).toHaveBeenCalledTimes(2);
        });

        it('should return 0 when nothing is stale', async () => {
            mockPrismaSession.findMany.mockResolvedValue([]);

            const closed = await service.sweepStaleSessions();

            expect(closed).toBe(0);
            expect(mockPrismaSession.update).not.toHaveBeenCalled();
        });
    });

    // ── markConnectedParticipantsDisconnected ─────────────────────────────────

    describe('markConnectedParticipantsDisconnected', () => {
        it('should disconnect connected players on open sessions', async () => {
            mockPrismaParticipant.updateMany.mockResolvedValue({ count: 3 });

            const count = await service.markConnectedParticipantsDisconnected();

            expect(count).toBe(3);
            expect(mockPrismaParticipant.updateMany).toHaveBeenCalledWith({
                where: {
                    status: ParticipantStatus.connected,
                    session: {
                        deletedAt: null,
                        status: { in: [SessionStatus.activated, SessionStatus.launched] },
                    },
                },
                data: { status: ParticipantStatus.disconnected },
            });
            expect(mockLiveMetrics.refreshLive).toHaveBeenCalled();
        });

        it('should not refresh gauges when nobody was connected', async () => {
            mockPrismaParticipant.updateMany.mockResolvedValue({ count: 0 });

            const count = await service.markConnectedParticipantsDisconnected();

            expect(count).toBe(0);
            expect(mockLiveMetrics.refreshLive).not.toHaveBeenCalled();
        });
    });
});
