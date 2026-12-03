import { Logger } from "@nestjs/common";
import { Request, Response } from "express";
import { handleProxy } from "@/proxy/proxy.controller";
import { ProxyService } from "@/proxy/proxy.service";

function mockResponse(): Response & { status: jest.Mock; json: jest.Mock; send: jest.Mock } {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
    send: jest.fn(),
    end: jest.fn(),
    setHeader: jest.fn(),
  };
  res.status.mockReturnValue(res);
  return res as unknown as Response & { status: jest.Mock; json: jest.Mock; send: jest.Mock };
}

describe("handleProxy internal routes guard", () => {
  let forward: jest.Mock;
  let proxyService: ProxyService;
  const logger = new Logger("test");

  beforeEach(() => {
    forward = jest.fn().mockResolvedValue({ status: 200, data: { ok: true }, headers: {} });
    proxyService = { forward } as unknown as ProxyService;
    jest.spyOn(logger, "warn").mockImplementation(() => undefined);
    jest.spyOn(logger, "debug").mockImplementation(() => undefined);
  });

  it("forwards a public route", async () => {
    const res = mockResponse();
    const req = { method: "GET", originalUrl: "/api/user/me", headers: {}, body: undefined } as unknown as Request;

    await handleProxy(req, res, "adventure", /^\/api/, proxyService, logger);

    expect(forward).toHaveBeenCalledWith("adventure", "GET", "/user/me", undefined, {});
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it.each([
    ["POST", "/api/user/internal/tokens", "adventure", /^\/api/],
    ["POST", "/payment/payments/internal/complete", "payment", /^\/payment/],
    ["GET", "/api/user/%69nternal/x/balance", "adventure", /^\/api/],
    ["PATCH", "/api/media/INTERNAL/x", "media", /^\/api/],
  ])("answers 404 to %s %s without calling the backend", async (method, url, serviceName, prefix) => {
    const res = mockResponse();
    const req = {
      method,
      originalUrl: url,
      headers: { "x-internal-service-secret": "secret" },
      body: { userId: "u", amount: 1 },
    } as unknown as Request;

    await handleProxy(req, res, serviceName, prefix, proxyService, logger);

    expect(forward).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(404);
  });
});
