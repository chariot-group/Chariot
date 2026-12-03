import { describe, expect, it, vi } from "vitest";
import {
  ACCOUNT_STATUS_CHANNEL,
  announceEmailValidated,
  onEmailValidatedElsewhere,
  refreshBeforeGate,
} from "@/lib/accountStatusSync";
import type { User } from "@/types/user";

// @see FR-user-email-verification: Prompt release after validation
const unverified: User = {
  keycloakId: "kc-1",
  email: "player@example.com",
  username: "player",
  balance: 0,
  history: [],
  accountStatus: { invalidFields: [], emailVerified: false, verificationEmailSentAt: null },
};
const verified: User = { ...unverified, accountStatus: { invalidFields: [], emailVerified: true } };

/** In-memory BroadcastChannel: every channel of the same name receives the others' messages. */
function fakeChannels() {
  const listeners = new Set<(event: Event) => void>();
  const factory = vi.fn((name: string) => {
    expect(name).toBe(ACCOUNT_STATUS_CHANNEL);
    const own = new Set<(event: Event) => void>();
    return {
      postMessage: (data: unknown) => listeners.forEach((l) => !own.has(l) && l({ data } as MessageEvent)),
      close: vi.fn(),
      addEventListener: (_: string, l: (event: Event) => void) => {
        own.add(l);
        listeners.add(l);
      },
      removeEventListener: (_: string, l: (event: Event) => void) => {
        own.delete(l);
        listeners.delete(l);
      },
    } as unknown as BroadcastChannel;
  });
  return factory;
}

describe("refreshBeforeGate", () => {
  it("nominal: a cached unverified user is re-read; a validation done meanwhile is announced", async () => {
    const refresh = vi.fn().mockResolvedValue(verified);
    const announce = vi.fn();

    await refreshBeforeGate(unverified, refresh, announce);

    expect(refresh).toHaveBeenCalledOnce();
    expect(announce).toHaveBeenCalledWith("kc-1");
  });

  it("edge: a user with no gate step is not re-read; a still unverified one is not announced", async () => {
    const refresh = vi.fn().mockResolvedValue(unverified);
    const announce = vi.fn();

    await refreshBeforeGate(verified, refresh, announce);
    expect(refresh).not.toHaveBeenCalled();

    await refreshBeforeGate(unverified, refresh, announce);
    expect(announce).not.toHaveBeenCalled();
  });

  it("failure: a failed read resolves anyway (the gate opens on the cached user)", async () => {
    const refresh = vi.fn().mockRejectedValue(new Error("network"));

    await expect(refreshBeforeGate(unverified, refresh, vi.fn())).resolves.toBeUndefined();
  });
});

describe("cross-tab validation signal", () => {
  it("race: a tab waiting on the gate re-checks as soon as another tab sees the validation", () => {
    const factory = fakeChannels();
    const recheck = vi.fn();
    const unsubscribe = onEmailValidatedElsewhere("kc-1", recheck, factory);

    announceEmailValidated("kc-1", factory);
    expect(recheck).toHaveBeenCalledOnce();

    unsubscribe();
    announceEmailValidated("kc-1", factory);
    expect(recheck).toHaveBeenCalledOnce();
  });

  it("edge: another account's signal is ignored", () => {
    const factory = fakeChannels();
    const recheck = vi.fn();
    onEmailValidatedElsewhere("kc-1", recheck, factory);

    announceEmailValidated("kc-2", factory);

    expect(recheck).not.toHaveBeenCalled();
  });

  it("failure: without BroadcastChannel nothing breaks (polling remains)", () => {
    expect(() => announceEmailValidated("kc-1", null)).not.toThrow();
    const unsubscribe = onEmailValidatedElsewhere("kc-1", vi.fn(), null);
    expect(() => unsubscribe()).not.toThrow();
  });
});
