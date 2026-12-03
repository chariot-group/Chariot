/**
 * Activity dates shown in the admin user directory.
 * @see FR-admin-user-directory: Activity dates
 */

/** `lastSeenAt` is written at most once per window and per user. */
export const LAST_SEEN_WRITE_INTERVAL_MS = 60 * 60 * 1000;

/** What the tracker last wrote for one user, kept in memory to skip useless writes. */
export interface ActivityMemo {
  lastSeenWrittenAt?: number;
  lastLoginSeconds?: number;
}

export interface ActivityUpdate {
  lastSeenAt?: Date;
  lastLoginAt?: Date;
}

/**
 * Decides which activity dates an authenticated call should write.
 * `authTimeSeconds` is the token's `auth_time` claim (seconds since epoch), when present.
 * Returns null when nothing needs writing.
 */
export function planActivityUpdate(
  memo: ActivityMemo | undefined,
  nowMs: number,
  authTimeSeconds?: number,
): ActivityUpdate | null {
  const update: ActivityUpdate = {};

  const lastSeen = memo?.lastSeenWrittenAt;
  if (
    lastSeen === undefined ||
    nowMs - lastSeen >= LAST_SEEN_WRITE_INTERVAL_MS
  ) {
    update.lastSeenAt = new Date(nowMs);
  }

  if (
    typeof authTimeSeconds === 'number' &&
    Number.isFinite(authTimeSeconds) &&
    authTimeSeconds > 0 &&
    (memo?.lastLoginSeconds === undefined ||
      authTimeSeconds > memo.lastLoginSeconds)
  ) {
    update.lastLoginAt = new Date(authTimeSeconds * 1000);
  }

  return update.lastSeenAt || update.lastLoginAt ? update : null;
}

/** Memo after a planned update has been applied. */
export function nextActivityMemo(
  memo: ActivityMemo | undefined,
  update: ActivityUpdate,
): ActivityMemo {
  return {
    lastSeenWrittenAt: update.lastSeenAt
      ? update.lastSeenAt.getTime()
      : memo?.lastSeenWrittenAt,
    lastLoginSeconds: update.lastLoginAt
      ? Math.floor(update.lastLoginAt.getTime() / 1000)
      : memo?.lastLoginSeconds,
  };
}
