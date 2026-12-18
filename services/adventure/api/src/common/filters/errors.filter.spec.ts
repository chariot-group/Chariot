import {
  ArgumentsHost,
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ErrorDetailsFilter } from '@/common/filters/errors.filter';

const run = (exception: unknown) => {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    setHeader: jest.fn(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => res,
      getRequest: () => ({ url: '/user/me' }),
    }),
  } as unknown as ArgumentsHost;
  new ErrorDetailsFilter().catch(exception, host);
  return { res, body: res.json.mock.calls[0][0] };
};

// @see FR-user-email-verification (machine-readable gate errors)
describe('ErrorDetailsFilter', () => {
  it('nominal: exposes the error code of a 403', () => {
    const { res, body } = run(
      new ForbiddenException({
        message: 'E-mail address not verified',
        code: 'EMAIL_NOT_VERIFIED',
      }),
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(body).toMatchObject({
      status: 403,
      detail: 'E-mail address not verified',
      code: 'EMAIL_NOT_VERIFIED',
    });
  });

  it('edge: a 429 carries the retry delay in the body and the Retry-After header', () => {
    const { res, body } = run(
      new HttpException(
        { message: 'Wait', code: 'COOLDOWN', retryAfterSeconds: 42 },
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );

    expect(body.retryAfterSeconds).toBe(42);
    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', '42');
  });

  it('failure: plain errors keep the former shape, without extension members', () => {
    const { body } = run(new BadRequestException('Bad input'));

    expect(body).toMatchObject({ status: 400, detail: 'Bad input' });
    expect(body).not.toHaveProperty('code');
    expect(body).not.toHaveProperty('retryAfterSeconds');
  });
});
