import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '@/resources/user/schemas/user.schema';
import {
  ActivityMemo,
  LAST_SEEN_WRITE_INTERVAL_MS,
  nextActivityMemo,
  planActivityUpdate,
} from '@/resources/user/user-activity';

/** Above this many tracked users the in-memory memo is reset (it only saves writes). */
const MEMO_MAX_ENTRIES = 50_000;

/**
 * Records `lastSeenAt` / `lastLoginAt` on the Chariot account for authenticated API calls.
 * Writes are conditional in Mongo, so several API instances never move a date backwards, and the
 * in-memory memo keeps it to about one write per user and per hour.
 * @see FR-admin-user-directory: Activity dates
 */
@Injectable()
export class UserActivityService {
  private readonly logger = new Logger(UserActivityService.name);
  private readonly memo = new Map<string, ActivityMemo>();

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  /** Never throws: tracking must not fail the user's request. */
  async track(
    keycloakId: string,
    authTimeSeconds?: number,
    nowMs = Date.now(),
  ): Promise<void> {
    const previous = this.memo.get(keycloakId);
    const update = planActivityUpdate(previous, nowMs, authTimeSeconds);
    if (!update) return;

    if (this.memo.size >= MEMO_MAX_ENTRIES) this.memo.clear();
    this.memo.set(keycloakId, nextActivityMemo(previous, update));

    try {
      const writes: Promise<unknown>[] = [];
      if (update.lastSeenAt) {
        const threshold = new Date(nowMs - LAST_SEEN_WRITE_INTERVAL_MS);
        writes.push(
          this.userModel
            .updateOne(
              {
                keycloakId,
                $or: [{ lastSeenAt: null }, { lastSeenAt: { $lt: threshold } }],
              },
              { $set: { lastSeenAt: update.lastSeenAt } },
            )
            .exec(),
        );
      }
      if (update.lastLoginAt) {
        writes.push(
          this.userModel
            .updateOne(
              {
                keycloakId,
                $or: [
                  { lastLoginAt: null },
                  { lastLoginAt: { $lt: update.lastLoginAt } },
                ],
              },
              { $set: { lastLoginAt: update.lastLoginAt } },
            )
            .exec(),
        );
      }
      const results = (await Promise.all(writes)) as {
        matchedCount?: number;
      }[];
      // Nothing matched: either another instance already wrote it, or the account does not exist
      // yet (call before the first `GET /user/me`). Forget the memo in the latter case.
      if (
        results.every((r) => !r?.matchedCount) &&
        !(await this.userModel.exists({ keycloakId }).exec())
      ) {
        this.memo.delete(keycloakId);
      }
    } catch (error) {
      // Forget the memo so the next call retries.
      this.memo.delete(keycloakId);
      this.logger.warn(`Activity tracking failed: ${(error as Error).message}`);
    }
  }
}
