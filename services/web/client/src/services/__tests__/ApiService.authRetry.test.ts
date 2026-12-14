import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const keycloakMock = {
  authenticated: true,
  token: "old-token",
  updateToken: vi.fn(),
  login: vi.fn(),
};

vi.mock("@/lib/keycloakInstance", () => ({
  getKeycloakInstance: () => keycloakMock,
  setKeycloakInstance: vi.fn(),
}));

vi.mock("@/logger/reportClientIssue", () => ({
  reportClientIssue: vi.fn(),
}));

vi.mock("@/hooks/useLocalePreference", () => ({
  buildKeycloakAuthOptions: () => ({ locale: "fr" }),
}));

/** Adapter answering 401 to every call, recording each attempt. */
function unauthorizedAdapter(): AxiosAdapter & { calls: InternalAxiosRequestConfig[] } {
  const calls: InternalAxiosRequestConfig[] = [];
  const handler = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    calls.push(config);
    const response = {
      status: 401,
      statusText: "Unauthorized",
      data: { detail: "Current password is incorrect" },
      headers: {},
      config,
    } as AxiosResponse;
    throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, null, response);
  };
  return Object.assign(handler, { calls });
}

describe("ApiService 401 interceptor (FR-user-password-change)", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test");
    keycloakMock.authenticated = true;
    keycloakMock.token = "old-token";
    keycloakMock.updateToken.mockReset();
    keycloakMock.login.mockReset();
  });

  it("nominal: un 401 avec skipAuthRetry n'envoie qu'une requête et remonte l'erreur", async () => {
    const { default: apiClient } = await import("@/services/ApiService");
    const adapter = unauthorizedAdapter();

    await expect(
      apiClient().put("/user/me/password", { currentPassword: "x", newPassword: "y" }, { adapter, skipAuthRetry: true }),
    ).rejects.toMatchObject({ response: { status: 401 } });

    expect(adapter.calls).toHaveLength(1);
  });

  it("guard: un 401 avec skipAuthRetry ne rafraîchit pas le token et ne redirige pas", async () => {
    const { default: apiClient } = await import("@/services/ApiService");
    const adapter = unauthorizedAdapter();

    await expect(
      apiClient().put("/user/me/password", {}, { adapter, skipAuthRetry: true }),
    ).rejects.toBeDefined();

    expect(keycloakMock.updateToken).not.toHaveBeenCalled();
    expect(keycloakMock.login).not.toHaveBeenCalled();
  });

  it("edge: sans skipAuthRetry, un 401 force le refresh puis rejoue une seule fois", async () => {
    keycloakMock.updateToken.mockImplementation(async () => {
      keycloakMock.token = "new-token";
      return true;
    });
    const { default: apiClient } = await import("@/services/ApiService");
    const adapter = unauthorizedAdapter();

    await expect(apiClient().put("/user/me", {}, { adapter })).rejects.toBeDefined();

    expect(keycloakMock.updateToken).toHaveBeenCalledWith(-1);
    expect(adapter.calls).toHaveLength(2);
    expect(adapter.calls[1].headers.Authorization).toBe("Bearer new-token");
  });
});

describe("UserService.changePassword", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.doUnmock("@/services/ApiService");
  });

  it("envoie le PUT avec skipAuthRetry et traduit le 401 en mot de passe incorrect", async () => {
    const putMock = vi.fn().mockRejectedValue({ response: { status: 401 } });
    vi.doMock("@/services/ApiService", () => ({ default: () => ({ put: putMock }) }));
    const { default: UserService } = await import("@/services/UserService");

    await expect(
      UserService.changePassword({ currentPassword: "wrong", newPassword: "NewPassword1!" }),
    ).rejects.toThrow("Current password is incorrect");

    expect(putMock).toHaveBeenCalledTimes(1);
    expect(putMock).toHaveBeenCalledWith(
      "/user/me/password",
      { currentPassword: "wrong", newPassword: "NewPassword1!" },
      { skipAuthRetry: true },
    );
  });
});
