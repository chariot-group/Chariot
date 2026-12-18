import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';

export const USERS_ACTIVITY_MAX_IDS = 1000;

/** @see FR-admin-business-kpis (Acquired Accounts Drill-Down) */
export class UsersActivityDto {
    @ApiProperty({
        description: 'Keycloak user IDs of the displayed accounts page (max 1000)',
        type: [String],
    })
    @IsArray()
    @ArrayMaxSize(USERS_ACTIVITY_MAX_IDS)
    @IsUUID('all', { each: true })
    userIds: string[];
}
