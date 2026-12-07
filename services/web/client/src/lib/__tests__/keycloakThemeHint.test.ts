import { afterEach, describe, expect, it, vi } from "vitest";
import type Keycloak from "keycloak-js";
import { appendThemeHint, installKeycloakThemeHint, KEYCLOAK_THEME_PARAM } from "@/lib/keycloakThemeHint";

const AUTH_URL = "https://sso.example/realms/chariot/protocol/openid-connect/auth?client_id=chariot-app&ui_locales=fr";

function stubStoredPreference(value: string) {
  const localStorage = { getItem: vi.fn(() => value), setItem: vi.fn() };
  vi.stubGlobal("window", { localStorage });
}

function fakeKeycloak(createLoginUrl: (options?: unknown) => Promise<string>) {
  return { createLoginUrl } as unknown as Keycloak;
}

describe("keycloakThemeHint (FR-frontend-design, Color theme)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("appends the preference and keeps the OIDC parameters", () => {
    const url = new URL(appendThemeHint(AUTH_URL, "light"));
    expect(url.searchParams.get(KEYCLOAK_THEME_PARAM)).toBe("light");
    expect(url.searchParams.get("client_id")).toBe("chariot-app");
    expect(url.searchParams.get("ui_locales")).toBe("fr");
  });

  it("login URLs carry the preference stored at redirect time, not at install time", async () => {
    const original = vi.fn(async () => AUTH_URL);
    const kc = fakeKeycloak(original);
    installKeycloakThemeHint(kc);

    stubStoredPreference("system");
    const options = { locale: "fr" };
    const url = new URL(await kc.createLoginUrl(options));

    expect(url.searchParams.get(KEYCLOAK_THEME_PARAM)).toBe("system");
    expect(original).toHaveBeenCalledWith(options);
  });

  it("sends dark when the stored value is invalid", async () => {
    const kc = fakeKeycloak(async () => AUTH_URL);
    installKeycloakThemeHint(kc);

    stubStoredPreference("sepia");
    const url = new URL(await kc.createLoginUrl());

    expect(url.searchParams.get(KEYCLOAK_THEME_PARAM)).toBe("dark");
  });

  it("propagates a failure to build the URL", async () => {
    const kc = fakeKeycloak(async () => {
      throw new Error("not initialized");
    });
    installKeycloakThemeHint(kc);

    await expect(kc.createLoginUrl()).rejects.toThrow("not initialized");
  });
});
