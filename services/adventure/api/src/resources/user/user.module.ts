import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { UserService } from '@/resources/user/user.service';
import { UserController } from '@/resources/user/user.controller';
import { KeycloakService } from '@/resources/user/keycloak.service';
import { User, UserSchema } from '@/resources/user/schemas/user.schema';
import {
  NewsletterFeedback,
  NewsletterFeedbackSchema,
} from '@/resources/user/schemas/newsletter-feedback.schema';
import { NewsletterService } from '@/resources/user/newsletter.service';
import { InternalGuard } from '@/common/guards/internal.guard';
import { UserActivityService } from '@/resources/user/user-activity.service';
import { UserActivityInterceptor } from '@/resources/user/user-activity.interceptor';
import { SessionAccessModule } from '@/common/session/session-access.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: NewsletterFeedback.name, schema: NewsletterFeedbackSchema },
    ]),
    SessionAccessModule,
  ],
  controllers: [UserController],
  providers: [
    UserService,
    NewsletterService,
    KeycloakService,
    InternalGuard,
    UserActivityService,
    { provide: APP_INTERCEPTOR, useClass: UserActivityInterceptor },
  ],
  exports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: NewsletterFeedback.name, schema: NewsletterFeedbackSchema },
    ]),
    UserService,
    KeycloakService,
  ],
})
export class UserModule {}
