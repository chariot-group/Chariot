import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

/**
 * Anti-abuse of guest sheets: Cloudflare Turnstile on creation, per-IP rate limit on creation and update.
 * @see FR-character-builder-guest — Anti-abuse
 */
export const TURNSTILE_TOKEN_HEADER = 'x-turnstile-token';
export const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type GuestAbuseAction = 'create' | 'update';

/** Requests allowed per client IP and per hour. */
export const GUEST_RATE_LIMITS: Record<GuestAbuseAction, number> = {
  create: 10,
  update: 60,
};
const WINDOW_MS = 60 * 60 * 1000;

const GUEST_ABUSE_KEY = 'guestAbuseAction';
export const GuestAbuse = (action: GuestAbuseAction) =>
  SetMetadata(GUEST_ABUSE_KEY, action);

type GuardRequest = {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
};

const firstHeader = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/**
 * Client IP: Cloudflare's header first, else the last `X-Forwarded-For` hop (added by the edge proxy, not the
 * client), else the socket address.
 */
export function clientIp(request: GuardRequest): string {
  const cloudflare = firstHeader(request.headers['cf-connecting-ip'])?.trim();
  if (cloudflare) return cloudflare;
  const forwarded = firstHeader(request.headers['x-forwarded-for'])
    ?.split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (forwarded?.length) return forwarded[forwarded.length - 1];
  return request.ip ?? 'unknown';
}

/** Sliding one-hour window per action and IP, in memory (one adventure instance). */
export class GuestRateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly now: () => number = Date.now) {}

  /** Records the request when allowed; `false` once the limit is reached. */
  take(action: GuestAbuseAction, ip: string): boolean {
    const key = `${action}:${ip}`;
    const since = this.now() - WINDOW_MS;
    const recent = (this.hits.get(key) ?? []).filter((at) => at > since);
    if (recent.length >= GUEST_RATE_LIMITS[action]) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(this.now());
    this.hits.set(key, recent);
    if (this.hits.size > 10_000) this.prune(since);
    return true;
  }

  private prune(since: number) {
    for (const [key, times] of this.hits) {
      if (!times.some((at) => at > since)) this.hits.delete(key);
    }
  }
}

type FetchLike = (
  url: string,
  init: { method: string; body: URLSearchParams },
) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

/** Verifies a Turnstile token with the secret key; any error counts as a failed check. */
export async function verifyTurnstile(
  secret: string,
  token: string,
  ip: string,
  fetchImpl: FetchLike = fetch as unknown as FetchLike,
): Promise<boolean> {
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip !== 'unknown') body.set('remoteip', ip);
    const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body,
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: unknown };
    return result.success === true;
  } catch {
    return false;
  }
}

@Injectable()
export class GuestAbuseGuard implements CanActivate {
  private readonly logger = new Logger(GuestAbuseGuard.name);
  private readonly limiter = new GuestRateLimiter();

  constructor(private readonly reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const action = this.reflector.get<GuestAbuseAction | undefined>(
      GUEST_ABUSE_KEY,
      context.getHandler(),
    );
    if (!action) return true;
    const request = context.switchToHttp().getRequest<GuardRequest>();
    const ip = clientIp(request);

    if (!this.limiter.take(action, ip)) {
      throw new HttpException(
        'Too many guest sheets from this address, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (action !== 'create') return true;
    const secret = process.env.TURNSTILE_SECRET_KEY;
    // Without a secret (local development, tests) the check is skipped; production must configure it.
    if (!secret) return true;
    const token = firstHeader(request.headers[TURNSTILE_TOKEN_HEADER])?.trim();
    if (!token || !(await verifyTurnstile(secret, token, ip))) {
      this.logger.warn('Guest sheet creation refused: Turnstile check failed');
      throw new ForbiddenException('Human verification failed');
    }
    return true;
  }
}
