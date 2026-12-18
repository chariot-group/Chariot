import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearPostLoginCompleted,
  hasCompletedPostLogin,
  isPostLoginUserSettled,
  markPostLoginCompleted,
  resolvePostLoginLocale,
  shouldDeferAccountLocaleSync,
  shouldAttemptPostLoginRedirect,
  shouldRedirectAfterLogin,
} from "@/lib/postLoginNavigation";

/** @see FR-post-auth-navigation: Post-Authentication Navigation Priority */
/** @see FR-user-cache-isolation: User Cache Isolation and Session Transition */
describe("FR-post-auth-navigation / FR-user-cache-isolation — post-login redirect guard", () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    vi.stubGlobal("window", {});
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      get length() {
        return store.size;
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("shouldRedirectAfterLogin", () => {
    it("nominal: redirects from locale root", () => {
      expect(shouldRedirectAfterLogin("/fr")).toBe(true);
      expect(shouldRedirectAfterLogin("/en")).toBe(true);
    });

    it("edge: does not redirect from character or welcome paths", () => {
      expect(shouldRedirectAfterLogin("/fr/characters/abc")).toBe(false);
      expect(shouldRedirectAfterLogin("/fr/welcome")).toBe(false);
      // FR-codex-share-link-preselection: the share link must survive SSO return.
      expect(shouldRedirectAfterLogin("/fr/characters/new/codex/65f1a2b3")).toBe(false);
      expect(shouldRedirectAfterLogin("/fr/campaigns/c1/groups/g1/characters/ch1")).toBe(false);
    });
  });

  describe("shouldAttemptPostLoginRedirect", () => {
    it("nominal: allows one attempt then blocks after mark", () => {
      const userId = "user-b";
      expect(shouldAttemptPostLoginRedirect("/fr", userId)).toBe(true);
      markPostLoginCompleted(userId);
      expect(hasCompletedPostLogin(userId)).toBe(true);
      expect(shouldAttemptPostLoginRedirect("/fr", userId)).toBe(false);
    });

    it("edge: different user is not blocked by another user's flag", () => {
      markPostLoginCompleted("user-a");
      expect(shouldAttemptPostLoginRedirect("/fr", "user-b")).toBe(true);
    });

    it("failure: missing userId still marks anon completion to stop remount loops", () => {
      expect(shouldAttemptPostLoginRedirect("/fr", null)).toBe(true);
      markPostLoginCompleted(null);
      expect(hasCompletedPostLogin(null)).toBe(true);
      expect(shouldAttemptPostLoginRedirect("/fr", null)).toBe(false);
      clearPostLoginCompleted();
    });
  });
});

/** @see FR-post-auth-navigation, FR-profile-language-preference — account locale vs SSO return URL */
describe("FR-post-auth-navigation — destination locale and account locale sync coordination", () => {
  describe("resolvePostLoginLocale", () => {
    it("nominal: account locale wins over the SSO return URL locale", () => {
      expect(resolvePostLoginLocale("/fr", "en")).toBe("en");
    });

    it("edge: no account locale keeps the URL locale, bare root falls back to fr", () => {
      expect(resolvePostLoginLocale("/es", undefined)).toBe("es");
      expect(resolvePostLoginLocale("/", null)).toBe("fr");
    });

    it("failure: an unsupported account locale is ignored", () => {
      expect(resolvePostLoginLocale("/fr", "de")).toBe("fr");
    });
  });

  describe("isPostLoginUserSettled", () => {
    it("nominal: loaded user is settled", () => {
      expect(isPostLoginUserSettled({ user: { id: "u" }, loading: false, error: null })).toBe(true);
    });

    it("edge: not fetched yet or loading is not settled (wait for the account locale)", () => {
      expect(isPostLoginUserSettled({ user: null, loading: false, error: null })).toBe(false);
      expect(isPostLoginUserSettled({ user: null, loading: true, error: null })).toBe(false);
    });

    it("failure: a failed user fetch is settled so the redirect falls back to the URL locale", () => {
      expect(isPostLoginUserSettled({ user: null, loading: false, error: "boom" })).toBe(true);
    });
  });

  describe("shouldDeferAccountLocaleSync", () => {
    it("nominal: the SSO landing root is left to the post-login navigation", () => {
      expect(shouldDeferAccountLocaleSync("/fr")).toBe(true);
      expect(shouldDeferAccountLocaleSync("/fr/auth/callback")).toBe(true);
    });

    it("edge: real pages still get the account locale applied", () => {
      expect(shouldDeferAccountLocaleSync("/fr/profile")).toBe(false);
      expect(shouldDeferAccountLocaleSync("/fr/welcome")).toBe(false);
      expect(shouldDeferAccountLocaleSync("/fr/characters/c1")).toBe(false);
    });
  });
});
