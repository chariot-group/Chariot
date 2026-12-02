import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  consumeEmailValidationToastKey,
  hasEmailValidatedMarker,
  isFirstConnectionJustValidated,
  markEmailChanged,
  stripEmailValidatedMarker,
} from "@/lib/emailValidationToast";

// @see FR-user-email-verification: Link landing
const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("emailValidationToast — landing marker", () => {
  it("nominal: the marker is detected, then stripped while keeping the other parameters", () => {
    const params = new URLSearchParams("emailValidated=1&tab=magic");

    expect(hasEmailValidatedMarker(params)).toBe(true);
    expect(stripEmailValidatedMarker("/fr", params)).toBe("/fr?tab=magic");
    expect(stripEmailValidatedMarker("/fr", new URLSearchParams("emailValidated=1"))).toBe("/fr");
  });

  it("failure: a missing or unknown marker value shows no toast", () => {
    expect(hasEmailValidatedMarker(new URLSearchParams(""))).toBe(false);
    expect(hasEmailValidatedMarker(new URLSearchParams("emailValidated=yes"))).toBe(false);
  });
});

describe("emailValidationToast — wording", () => {
  it("nominal: without an address change the toast says « validated »", () => {
    expect(consumeEmailValidationToastKey(1_000)).toBe("validated");
  });

  it("edge: a recent change words one toast « changed and validated », then the mark is consumed", () => {
    markEmailChanged(1_000);

    expect(consumeEmailValidationToastKey(2_000)).toBe("changedAndValidated");
    expect(consumeEmailValidationToastKey(3_000)).toBe("validated");
  });

  it("edge: a change older than a day no longer explains the validation", () => {
    markEmailChanged(0);

    expect(consumeEmailValidationToastKey(25 * 60 * 60 * 1000)).toBe("validated");
  });

  it("failure: blocked storage falls back to « validated »", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
      },
    });

    expect(() => markEmailChanged()).not.toThrow();
    expect(consumeEmailValidationToastKey()).toBe("validated");
  });
});

describe("emailValidationToast — first connection flag", () => {
  it("nominal: the API flag of a just-validated first connection asks for the toast", () => {
    expect(isFirstConnectionJustValidated({ accountStatus: { justValidated: true } })).toBe(true);
  });

  it("edge: later connections (no flag) show nothing", () => {
    expect(isFirstConnectionJustValidated({ accountStatus: {} })).toBe(false);
    expect(isFirstConnectionJustValidated({})).toBe(false);
  });

  it("failure: no loaded user shows nothing", () => {
    expect(isFirstConnectionJustValidated(null)).toBe(false);
  });
});
