/**
 * Tracks overlapping requests so that only the latest one applies its result: an answer that arrives after a newer
 * request was started (e.g. the previous space's list after a space switch) is stale and must be ignored.
 */
export type LatestRequestGuard = {
  /** Starts a request and returns its token. */
  start: () => number;
  /** Whether `token` is still the latest request. */
  isLatest: (token: number) => boolean;
};

export function createLatestRequestGuard(): LatestRequestGuard {
  let latest = 0;
  return {
    start: () => ++latest,
    isLatest: (token) => token === latest,
  };
}
