import {
  ArgumentMetadata,
  BadRequestException,
  ValidationPipe,
} from '@nestjs/common';
import { AddTokensInternalDto } from '@/resources/user/dto/add-tokens-internal.dto';
import { UserController } from '@/resources/user/user.controller';
import { UserService } from '@/resources/user/user.service';
import { SessionAccessService } from '@/common/session/session-access.service';
import { NewsletterService } from '@/resources/user/newsletter.service';

// Same pipe configuration as main.ts.
const pipe = new ValidationPipe({ whitelist: true });
const metadata: ArgumentMetadata = {
  type: 'body',
  metatype: AddTokensInternalDto,
  data: '',
};

describe('AddTokensInternalDto (POST /user/internal/tokens)', () => {
  it('nominal: accepts a userId and a strictly positive integer amount', async () => {
    const result = await pipe.transform(
      { userId: 'user-1', amount: 50 },
      metadata,
    );
    expect(result).toEqual({ userId: 'user-1', amount: 50 });
  });

  it('edge: accepts amount 1 and very large integer amounts (no upper bound)', async () => {
    await expect(
      pipe.transform({ userId: 'user-1', amount: 1 }, metadata),
    ).resolves.toEqual({ userId: 'user-1', amount: 1 });
    await expect(
      pipe.transform({ userId: 'user-1', amount: 10_000_000 }, metadata),
    ).resolves.toEqual({ userId: 'user-1', amount: 10_000_000 });
  });

  it('edge: strips unknown properties', async () => {
    const result = await pipe.transform(
      { userId: 'user-1', amount: 5, balance: 999999 },
      metadata,
    );
    expect(result).toEqual({ userId: 'user-1', amount: 5 });
  });

  it.each([
    ['missing userId', { amount: 10 }],
    ['empty userId', { userId: '', amount: 10 }],
    ['non-string userId', { userId: 42, amount: 10 }],
    ['missing amount', { userId: 'user-1' }],
    ['zero amount', { userId: 'user-1', amount: 0 }],
    ['negative amount', { userId: 'user-1', amount: -5 }],
    ['decimal amount', { userId: 'user-1', amount: 1.5 }],
    ['string amount', { userId: 'user-1', amount: '10' }],
    ['NaN amount', { userId: 'user-1', amount: Number.NaN }],
    ['Infinity amount', { userId: 'user-1', amount: Number.POSITIVE_INFINITY }],
  ])('failure: rejects %s with 400', async (_label, body) => {
    await expect(pipe.transform(body, metadata)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('UserController.addTokensInternal', () => {
  it('nominal: credits the validated amount to the user', async () => {
    const userService = { addTokens: jest.fn().mockResolvedValue(undefined) };
    const controller = new UserController(
      userService as unknown as UserService,
      {} as NewsletterService,
      {} as SessionAccessService,
    );

    const result = await controller.addTokensInternal({
      userId: 'user-1',
      amount: 25,
    });

    expect(userService.addTokens).toHaveBeenCalledWith('user-1', 25);
    expect(result).toEqual({ message: 'Added 25 tokens to user user-1' });
  });
});
