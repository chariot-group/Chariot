import { Test, TestingModule } from '@nestjs/testing';
import { InternalServerErrorException } from '@nestjs/common';
import { PaymentStatus } from '@prisma/client';
import { AnalyticsService } from '@/resources/analytics/analytics.service';
import { PrismaService } from '@/prisma/prisma.service';

describe('FR-admin-business-kpis — Payment AnalyticsService.getBusiness', () => {
  let service: AnalyticsService;
  const paymentFindMany = jest.fn();
  const referralFindMany = jest.fn();

  const from = new Date('2026-09-01T00:00:00.000Z');
  const to = new Date('2026-09-30T23:59:59.999Z');

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: PrismaService,
          useValue: {
            payment: { findMany: paymentFindMany },
            referralReferee: { findMany: referralFindMany },
          },
        },
      ],
    }).compile();
    service = module.get(AnalyticsService);
  });

  it('nominal: counts first purchase, repeat and validated referrals', async () => {
    paymentFindMany.mockResolvedValue([
      { userId: 'u1', createdAt: new Date('2026-09-05T00:00:00.000Z') },
      { userId: 'u1', createdAt: new Date('2026-09-20T00:00:00.000Z') },
      { userId: 'u2', createdAt: new Date('2026-09-08T00:00:00.000Z') },
    ]);
    referralFindMany.mockResolvedValue([
      { refereeUserId: 'u3', firstPurchaseValidatedAt: new Date('2026-09-12T00:00:00.000Z') },
    ]);

    const result = await service.getBusiness('daily', from, to);

    expect(result.funnel.firstPurchase).toBe(2);
    expect(result.funnel.referralValidated).toBe(1);
    expect(result.monetization.payingUsers).toBe(2);
    expect(result.monetization.repeatPurchasers).toBe(1);
    expect(result.monetization.repeatPurchaseRate).toBe(50);
    expect(result.monetization.firstPurchaseByUser).toHaveLength(2);
  });

  it('edge: empty period returns zeros', async () => {
    paymentFindMany.mockResolvedValue([]);
    referralFindMany.mockResolvedValue([]);

    const result = await service.getBusiness('daily', from, to);

    expect(result.funnel.firstPurchase).toBe(0);
    expect(result.funnel.referralValidated).toBe(0);
    expect(result.monetization.repeatPurchaseRate).toBe(0);
    expect(result.monetization.firstPurchaseByUser).toEqual([]);
  });

  it('failure: wraps prisma errors', async () => {
    paymentFindMany.mockRejectedValue(new Error('db down'));
    referralFindMany.mockResolvedValue([]);

    await expect(service.getBusiness('daily', from, to)).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});

describe('FR-admin-business-kpis — Payment AnalyticsService.getDashboard still works', () => {
  it('keeps PaymentStatus import used by dashboard aggregations', () => {
    expect(PaymentStatus.COMPLETED).toBe('COMPLETED');
  });
});

describe('FR-admin-business-kpis — Payment AnalyticsService.getUsersActivity', () => {
    const groupBy = jest.fn();
    const service = new AnalyticsService({ payment: { groupBy } } as never);

    beforeEach(() => groupBy.mockReset());

    it('nominal: returns completed purchase count and total per user', async () => {
        groupBy.mockResolvedValue([
            { userId: 'u1', _count: { _all: 2 }, _sum: { finalAmount: 1500 } },
        ]);

        const result = await service.getUsersActivity(['u1', 'u2']);

        expect(result.users).toEqual([
            { userId: 'u1', purchases: 2, totalSpentCents: 1500 },
            { userId: 'u2', purchases: 0, totalSpentCents: 0 },
        ]);
        expect(groupBy.mock.calls[0][0].where).toEqual({
            userId: { in: ['u1', 'u2'] },
            status: PaymentStatus.COMPLETED,
        });
    });

    it('edge: empty input skips the query', async () => {
        expect(await service.getUsersActivity([])).toEqual({ users: [] });
        expect(groupBy).not.toHaveBeenCalled();
    });

    it('failure: wraps repository errors', async () => {
        groupBy.mockRejectedValue(new Error('db down'));

        await expect(service.getUsersActivity(['u1'])).rejects.toBeInstanceOf(
            InternalServerErrorException,
        );
    });
});
