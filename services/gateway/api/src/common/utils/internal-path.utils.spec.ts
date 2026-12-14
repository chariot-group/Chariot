import { hasInternalSegment } from "@/common/utils/internal-path.utils";

describe("hasInternalSegment", () => {
  it.each([
    "/api/user/internal/tokens",
    "/api/user/internal/abc/balance",
    "/payment/payments/internal/complete",
    "/api/characters/internal/42/owner",
    "/session/internal/x",
    "/api/media/internal",
    "/api/user/INTERNAL/tokens",
    "/api/user/Internal/tokens",
    "/api/user/%69nternal/tokens",
    "/api/user/%49NTERNAL/tokens",
    "/api/user/internal/tokens?x=1",
    "/api/user//internal//tokens",
  ])("blocks %s", (url) => {
    expect(hasInternalSegment(url)).toBe(true);
  });

  it.each([
    "/api/user/me",
    "/api/internals",
    "/api/international/x",
    "/api/user/my-internal",
    "/api/search?q=internal",
    "/api/search?path=/internal/x",
    "/api/page#internal",
    "/",
    "",
  ])("lets %s through", (url) => {
    expect(hasInternalSegment(url)).toBe(false);
  });

  it("does not throw on malformed percent-encoding", () => {
    expect(hasInternalSegment("/api/%E0%A4%A/internal")).toBe(true);
    expect(hasInternalSegment("/api/%E0%A4%A/me")).toBe(false);
  });
});
