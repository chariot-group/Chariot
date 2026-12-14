import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { IS_OPTIONAL_AUTH_KEY } from '@/common/decorators/optional-auth.decorator';
import { ALLOW_UNVERIFIED_EMAIL_KEY } from '@/common/decorators/allow-unverified-email.decorator';
import * as jwt from 'jsonwebtoken';
import { JwksClient } from 'jwks-rsa';

type DecodedToken = jwt.JwtPayload & {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  preferred_username?: string;
  auth_time?: number;
  realm_access?: unknown;
  resource_access?: unknown;
};

/** Keycloak names service account users `service-account-<clientId>`. */
const SERVICE_ACCOUNT_PREFIX = 'service-account-';

@Injectable()
export class KeycloakAuthGuard implements CanActivate, OnModuleInit {
  private readonly logger = new Logger(KeycloakAuthGuard.name);
  private jwksClient: JwksClient;
  private keycloakInternalUrl: string;
  private keycloakExternalUrl: string;
  private realm: string;
  private clientId: string;

  constructor(
    private reflector: Reflector,
    private configService: ConfigService,
  ) {}

  onModuleInit() {
    // URL interne pour récupérer les clés JWKS
    this.keycloakInternalUrl = this.configService.get<string>(
      'KEYCLOAK_INTERNAL_URL',
    );
    // URL externe pour accepter les tokens émis par le frontend
    this.keycloakExternalUrl = this.configService.get<string>('KEYCLOAK_URL');
    this.realm = this.configService.get<string>('KEYCLOAK_REALM');
    this.clientId = this.configService.get<string>('KEYCLOAK_CLIENT_ID');

    if (!this.keycloakInternalUrl || !this.realm) {
      throw new Error(
        'KEYCLOAK_INTERNAL_URL and KEYCLOAK_REALM must be defined',
      );
    }

    this.logger.log(
      `Keycloak Auth Guard initialized with internal URL: ${this.keycloakInternalUrl}`,
    );

    const jwksUri = `${this.keycloakInternalUrl}/realms/${this.realm}/protocol/openid-connect/certs`;

    this.jwksClient = new JwksClient({
      jwksUri,
      cache: true,
      cacheMaxAge: 86400000, // 24 heures
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Permettre les requêtes OPTIONS (CORS preflight)
    if (request.method === 'OPTIONS') {
      return true;
    }

    // Vérifier si la route est publique
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Extraire le token
    const authHeader = request.headers.authorization;

    // Open without an account; a token sent anyway is verified (FR-character-builder-guest).
    if (!authHeader && this.isOptionalAuth(context)) {
      return true;
    }

    if (!authHeader) {
      this.logger.debug('No authorization header');
      throw new UnauthorizedException('No authorization header');
    }

    const [bearer, token] = authHeader.split(' ');

    if (bearer !== 'Bearer' || !token) {
      this.logger.debug('Invalid authorization format');
      throw new UnauthorizedException('Invalid authorization format');
    }

    try {
      const decoded = await this.verifyToken(token);

      if (!decoded.sub) {
        this.logger.warn("Invalid token: missing 'sub' claim");
        throw new UnauthorizedException(
          'Invalid token: missing user ID (sub claim)',
        );
      }

      request.user = {
        keycloakId: decoded.sub,
        email: decoded.email,
        username: decoded.preferred_username,
        realm_access: decoded.realm_access,
        resource_access: decoded.resource_access,
        // Keycloak login time, read by the activity tracker (FR-admin-user-directory)
        authTime:
          typeof decoded.auth_time === 'number' ? decoded.auth_time : undefined,
      };

      this.assertEmailVerified(context, decoded);

      return true;
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      this.logger.warn(`Token validation failed: ${(error as Error).message}`);
      throw new UnauthorizedException('Invalid token');
    }
  }

  private isOptionalAuth(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(IS_OPTIONAL_AUTH_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    );
  }

  /**
   * An unverified e-mail locks every protected resource, except the endpoints the account gate
   * needs. Read from the token claim (refreshed by the client once the link is confirmed);
   * service accounts are excluded.
   * @see FR-user-email-verification
   */
  private assertEmailVerified(
    context: ExecutionContext,
    decoded: DecodedToken,
  ): void {
    if (decoded.email_verified === true) return;
    if (decoded.preferred_username?.startsWith(SERVICE_ACCOUNT_PREFIX)) return;

    const allowed = this.reflector.getAllAndOverride<boolean>(
      ALLOW_UNVERIFIED_EMAIL_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (allowed) return;

    throw new ForbiddenException({
      message: 'E-mail address not verified',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }

  private async verifyToken(token: string): Promise<DecodedToken> {
    return new Promise((resolve, reject) => {
      // Décoder le header pour obtenir le kid (key ID)
      const decodedHeader = jwt.decode(token, { complete: true });

      if (!decodedHeader || typeof decodedHeader === 'string') {
        return reject(new Error('Invalid token structure'));
      }

      const kid = decodedHeader.header.kid;

      if (!kid) {
        return reject(new Error('No kid in token header'));
      }

      // Récupérer la clé publique correspondante
      this.jwksClient.getSigningKey(kid, (err, key) => {
        if (err) {
          this.logger.error(
            `Error getting signing key: ${err.message}`,
            err.stack,
          );
          return reject(err);
        }

        const signingKey = key.getPublicKey();

        // Vérifier le token avec la clé publique (sans vérifier l'issuer strictement)
        jwt.verify(
          token,
          signingKey,
          {
            algorithms: ['RS256'],
            // Ne pas vérifier l'issuer ici, on le valide manuellement après
          },
          (verifyErr, decoded) => {
            if (verifyErr) {
              this.logger.debug(`JWT verify error: ${verifyErr.message}`);
              return reject(verifyErr);
            }

            if (!decoded || typeof decoded === 'string') {
              return reject(new Error('Invalid token payload'));
            }

            // Valider manuellement l'issuer (accepter URL interne ou externe)
            const validIssuers = [
              `${this.keycloakInternalUrl}/realms/${this.realm}`,
              `${this.keycloakExternalUrl}/realms/${this.realm}`,
            ].filter(Boolean);

            const payload = decoded as DecodedToken;
            if (payload.iss && !validIssuers.includes(payload.iss)) {
              this.logger.warn(
                `Invalid issuer: ${payload.iss}. Expected one of: ${validIssuers.join(', ')}`,
              );
              return reject(new Error('Invalid token issuer'));
            }

            resolve(payload);
          },
        );
      });
    });
  }
}
