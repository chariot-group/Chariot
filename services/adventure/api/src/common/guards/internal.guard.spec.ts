import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import {
  InternalGuard,
  isValidInternalSecret,
} from '@/common/guards/internal.guard';

function contextWithHeaders(
  headers: Record<string, unknown>,
): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  } as unknown as ExecutionContext;
}

describe('InternalGuard', () => {
  const previous = process.env.INTERNAL_SERVICE_SECRET;
  let guard: InternalGuard;

  beforeEach(() => {
    process.env.INTERNAL_SERVICE_SECRET = 's3cret-value';
    guard = new InternalGuard();
  });

  afterAll(() => {
    process.env.INTERNAL_SERVICE_SECRET = previous;
  });

  it('allows a request carrying the expected secret', () => {
    expect(
      guard.canActivate(
        contextWithHeaders({ 'x-internal-service-secret': 's3cret-value' }),
      ),
    ).toBe(true);
  });

  it.each([
    ['missing header', {}],
    ['wrong secret', { 'x-internal-service-secret': 's3cret-valuX' }],
    ['different length', { 'x-internal-service-secret': 's3cret' }],
    ['empty header', { 'x-internal-service-secret': '' }],
    [
      'repeated header',
      { 'x-internal-service-secret': ['s3cret-value', 's3cret-value'] },
    ],
  ])('rejects with 403 on %s', (_label, headers) => {
    expect(() => guard.canActivate(contextWithHeaders(headers))).toThrow(
      ForbiddenException,
    );
  });

  it('rejects every call when the secret is not configured', () => {
    process.env.INTERNAL_SERVICE_SECRET = '';
    expect(() =>
      guard.canActivate(
        contextWithHeaders({ 'x-internal-service-secret': '' }),
      ),
    ).toThrow(ForbiddenException);
  });

  it('isValidInternalSecret is false when expected is undefined', () => {
    expect(isValidInternalSecret('anything', undefined)).toBe(false);
  });
});
