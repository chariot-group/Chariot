import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { Request } from 'express';

export const INTERNAL_SECRET_HEADER = 'x-internal-service-secret';

/**
 * Constant-time comparison of the inter-service secret (FR-security-internal-routes).
 * Both sides are hashed first so the compared buffers always have the same length.
 */
export function isValidInternalSecret(
  received: unknown,
  expected: string | undefined,
): boolean {
  if (!expected || typeof received !== 'string' || received.length === 0) {
    return false;
  }
  const receivedDigest = createHash('sha256').update(received).digest();
  const expectedDigest = createHash('sha256').update(expected).digest();
  return timingSafeEqual(receivedDigest, expectedDigest);
}

@Injectable()
export class InternalGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const secret = request.headers[INTERNAL_SECRET_HEADER];

    if (!isValidInternalSecret(secret, process.env.INTERNAL_SERVICE_SECRET)) {
      throw new ForbiddenException('Invalid internal service secret');
    }

    return true;
  }
}
