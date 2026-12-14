import { Module } from '@nestjs/common';
import { UserModule } from '@/resources/user/user.module';
import { AdminUsersController } from '@/resources/admin-users/admin-users.controller';
import { AdminUsersService } from '@/resources/admin-users/admin-users.service';

/** @see FR-admin-user-directory */
@Module({
  imports: [UserModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
})
export class AdminUsersModule {}
