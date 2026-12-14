import { getAccountGateSteps } from "@/lib/accountGate";
import type { User } from "@/types/user";

/**
 * Prompt release of the account gate after an e-mail validation.
 * @see FR-user-email-verification: Prompt release after validation
 */

export const ACCOUNT_STATUS_CHANNEL = "chariot:account-status";

interface EmailValidatedMessage {
  type: "email-validated";
  userId: string;
}

type ChannelFactory = (name: string) => Pick<BroadcastChannel, "postMessage" | "close" | "addEventListener" | "removeEventListener">;

const defaultFactory: ChannelFactory | null =
  typeof BroadcastChannel === "undefined" ? null : (name) => new BroadcastChannel(name);

/** Tells the other tabs of this browser that this account's address is now validated. */
export function announceEmailValidated(userId: string, factory: ChannelFactory | null = defaultFactory): void {
  if (!factory) return;
  const channel = factory(ACCOUNT_STATUS_CHANNEL);
  const message: EmailValidatedMessage = { type: "email-validated", userId };
  channel.postMessage(message);
  channel.close();
}

/**
 * Calls `onValidated` when another tab reports this account validated. Returns the unsubscribe
 * function; a browser without BroadcastChannel simply keeps polling.
 */
export function onEmailValidatedElsewhere(
  userId: string,
  onValidated: () => void,
  factory: ChannelFactory | null = defaultFactory,
): () => void {
  if (!factory) return () => undefined;
  const channel = factory(ACCOUNT_STATUS_CHANNEL);
  const listener = (event: Event) => {
    const data = (event as MessageEvent<Partial<EmailValidatedMessage>>).data;
    if (data?.type === "email-validated" && data.userId === userId) onValidated();
  };
  channel.addEventListener("message", listener);
  return () => {
    channel.removeEventListener("message", listener);
    channel.close();
  };
}

/**
 * Before opening the gate on a user read from the browser cache, re-reads it from the API: a
 * validation done meanwhile (in another tab, by the link) must not show the e-mail step again.
 * Resolves once the gate can be decided; a failed read falls back to the cached user (fail open
 * as before, the API keeps enforcing the verification). When the fresh user no longer has the
 * e-mail step, the other tabs are told at once.
 */
export async function refreshBeforeGate(
  cached: User | null | undefined,
  refresh: () => Promise<User>,
  announce: (userId: string) => void = announceEmailValidated,
): Promise<void> {
  const cachedSteps = getAccountGateSteps(cached);
  if (cachedSteps.length === 0) return;
  try {
    const fresh = await refresh();
    if (cachedSteps.includes("email") && fresh?.accountStatus?.emailVerified === true) {
      announce(fresh.keycloakId);
    }
  } catch {
    // Cached user kept: the gate opens on it and its own polling re-checks.
  }
}
