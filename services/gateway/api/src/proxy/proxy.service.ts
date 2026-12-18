import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { HttpService } from "@nestjs/axios";
import { AxiosResponse } from "axios";
import { firstValueFrom } from "rxjs";
import { ServicesConfig } from "@/proxy/services.config";
import { INTERNAL_SECRET_HEADER } from "@/common/utils/internal-path.utils";
import { GatewayMetricsService } from "@/metrics/gateway-metrics.service";
import { classifyProxyError } from "@/common/utils/request-log.utils";
import { instance } from "@/logger/winston.logger";

/**
 * Request headers never forwarded to a backend (compared lowercase): hop-by-hop headers recomputed by
 * axios, and the inter-service secret, which a public client must not relay (FR-security-internal-routes).
 */
const STRIPPED_HEADERS = new Set(["host", "connection", "content-length", INTERNAL_SECRET_HEADER]);

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly servicesConfig: ServicesConfig,
    private readonly gatewayMetrics: GatewayMetricsService,
  ) {}

  /**
   * Forward request to the specified service
   * @param serviceName - Name of the target service (e.g., 'adventure', 'users')
   * @param method - HTTP method
   * @param path - Request path (without service prefix)
   * @param body - Request body
   * @param headers - Request headers
   * @returns Axios response
   */
  async forward(
    serviceName: string,
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<AxiosResponse> {
    // Validate service exists
    if (!this.servicesConfig.hasService(serviceName)) {
      this.logger.warn(`Attempt to access unconfigured service: ${serviceName}`);
      throw new BadRequestException(`Service '${serviceName}' is not available`);
    }

    const service = this.servicesConfig.getService(serviceName);
    const url = `${service.url}${path}`;

    const cleanHeaders = Object.fromEntries(
      Object.entries(headers ?? {}).filter(([key]) => !STRIPPED_HEADERS.has(key.toLowerCase())),
    );

    this.logger.debug(`Forwarding ${method} request to ${serviceName}: ${url}`);

    try {
      const observable = this.httpService.request({
        method: method.toLowerCase(),
        url,
        data: body,
        headers: cleanHeaders,
        validateStatus: () => true, // Accept all status codes
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });

      const response = await firstValueFrom(observable);

      this.logger.debug(`Received response from ${serviceName}: ${response.status}`);
      return response;
    } catch (error: unknown) {
      const errorType = classifyProxyError(error);
      this.gatewayMetrics.recordProxyError(serviceName, errorType);

      const errorMessage = error instanceof Error ? error.message : "Unknown forwarding error";
      const errorStack = error instanceof Error ? error.stack : undefined;

      instance.error({
        message: `Proxy error ${method} ${serviceName}${path}: ${errorMessage}`,
        context: "ProxyService",
        backend: serviceName,
        method,
        path,
        error_type: errorType,
        stack: errorStack,
      });

      throw error;
    }
  }

  /**
   * @deprecated Use forward('adventure', ...) instead
   */
  async forwardToAdventure(
    method: string,
    path: string,
    body?: unknown,
    headers?: Record<string, string>,
  ): Promise<AxiosResponse> {
    return this.forward("adventure", method, path, body, headers);
  }

  /**
   * Check if a service is configured and available
   */
  hasService(serviceName: string): boolean {
    return this.servicesConfig.hasService(serviceName);
  }

  /**
   * Get all configured services
   */
  getAvailableServices(): string[] {
    return this.servicesConfig.getEnabledServices().map((service) => service.name);
  }
}
