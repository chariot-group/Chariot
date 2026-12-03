import { beforeEach, describe, expect, it, vi } from "vitest";

const postMock = vi.fn();

vi.mock("@/services/ApiService", () => ({
  default: () => ({ post: postMock }),
}));

const { default: UserService } = await import("@/services/UserService");

// @see FR-user-email-verification
describe("UserService.sendVerificationEmail", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("nominal: returns the cooldown started by the send", async () => {
    postMock.mockResolvedValue({ data: { data: { alreadyVerified: false, retryAfterSeconds: 60 } } });

    await expect(UserService.sendVerificationEmail()).resolves.toEqual({ status: "sent", retryAfterSeconds: 60 });
    expect(postMock).toHaveBeenCalledWith("/user/me/verification-email");
  });

  it("edge: a 429 becomes a cooldown with the remaining delay, an already verified address is reported", async () => {
    postMock.mockRejectedValueOnce({ response: { status: 429, data: { retryAfterSeconds: 37 } } });
    await expect(UserService.sendVerificationEmail()).resolves.toEqual({ status: "cooldown", retryAfterSeconds: 37 });

    postMock.mockResolvedValueOnce({ data: { data: { alreadyVerified: true, retryAfterSeconds: 0 } } });
    await expect(UserService.sendVerificationEmail()).resolves.toEqual({ status: "alreadyVerified" });
  });

  it("failure: any other error is reported as failed, never thrown", async () => {
    postMock.mockImplementation(async () => {
      throw { response: { status: 503, data: { code: "VERIFICATION_EMAIL_FAILED" } } };
    });

    await expect(UserService.sendVerificationEmail()).resolves.toEqual({ status: "failed" });
  });
});
