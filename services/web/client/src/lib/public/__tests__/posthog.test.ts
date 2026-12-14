import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const consent = vi.hoisted(() => ({ value: null as "granted" | "denied" | null }));
const loader = vi.hoisted(() => ({ fail: false, count: 0 }));
const instance = vi.hoisted(() => ({
  init: vi.fn(),
  opt_in_capturing: vi.fn(),
  capture: vi.fn(),
  register: vi.fn(),
}));

vi.mock("@/lib/public/analyticsConsent", () => ({ getStoredConsent: () => consent.value }));
vi.mock("posthog-js", () => {
  loader.count += 1;
  return {
    get default() {
      if (loader.fail) throw new Error("chunk load failed");
      return instance;
    },
  };
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function loadFacade() {
  vi.resetModules();
  return import("@/lib/public/posthog");
}

describe("PostHog facade of the public pages (FR-public-site — Analytics)", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.stubGlobal("window", {});
    consent.value = null;
    loader.fail = false;
    loader.count = 0;
    Object.values(instance).forEach((fn) => fn.mockClear());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("loads posthog-js once consent is granted, then captures", async () => {
    consent.value = "granted";
    const { posthog } = await loadFacade();
    posthog.capture("pack_cta_clicked", { packId: "p1" });
    posthog.register({ locale: "fr" });
    await flush();
    expect(instance.init).toHaveBeenCalledTimes(1);
    expect(instance.capture).toHaveBeenCalledWith("pack_cta_clicked", { packId: "p1" });
    expect(instance.register).toHaveBeenCalledWith({ locale: "fr" });
  });

  it("never loads posthog-js without consent", async () => {
    consent.value = "denied";
    const init = instance.init;
    const { posthog, initPostHogIfConsented } = await loadFacade();
    initPostHogIfConsented();
    posthog.capture("hero_cta_clicked");
    await flush();
    expect(init).not.toHaveBeenCalled();
    expect(instance.capture).not.toHaveBeenCalled();
  });

  it("swallows a failed load and retries on the next event", async () => {
    consent.value = "granted";
    loader.fail = true;
    const { posthog, initPostHog } = await loadFacade();
    await expect(initPostHog()).resolves.toBeNull();
    expect(instance.capture).not.toHaveBeenCalled();
    loader.fail = false;
    posthog.capture("faq_opened");
    await flush();
    await flush();
    expect(instance.capture).toHaveBeenCalledWith("faq_opened", undefined);
  });
});
