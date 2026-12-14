import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, finalize } from 'rxjs';
import { UserActivityService } from '@/resources/user/user-activity.service';

/** Keycloak names service account users `service-account-<clientId>`. */
const SERVICE_ACCOUNT_PREFIX = 'service-account-';

/**
 * Feeds the activity tracker from every authenticated HTTP call, without delaying the response.
 * Runs once the handler is done, so an account created by this very call (first `GET /user/me`)
 * is already there to be updated.
 * @see FR-admin-user-directory: Activity dates
 */
@Injectable()
export class UserActivityInterceptor implements NestInterceptor {
  constructor(private readonly activity: UserActivityService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const user = context.switchToHttp().getRequest()?.user as
      { keycloakId?: string; username?: string; authTime?: number } | undefined;
    if (
      !user?.keycloakId ||
      user.username?.startsWith(SERVICE_ACCOUNT_PREFIX)
    ) {
      return next.handle();
    }
    return next.handle().pipe(
      finalize(() => {
        void this.activity.track(user.keycloakId, user.authTime);
      }),
    );
  }
}
