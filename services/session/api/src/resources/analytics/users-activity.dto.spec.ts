import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UsersActivityDto } from '@/resources/analytics/users-activity.dto';

const uuid = (n: number) => `${n.toString(16).padStart(8, '0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`;

describe('FR-admin-business-kpis — UsersActivityDto', () => {
    it('nominal: accepts up to 1000 UUIDs', async () => {
        const dto = plainToInstance(UsersActivityDto, {
            userIds: Array.from({ length: 1000 }, (_, i) => uuid(i)),
        });
        expect(await validate(dto)).toHaveLength(0);
    });

    it('edge: accepts an empty list', async () => {
        const dto = plainToInstance(UsersActivityDto, { userIds: [] });
        expect(await validate(dto)).toHaveLength(0);
    });

    it('failure: rejects more than 1000 IDs or non-UUID values', async () => {
        const tooMany = plainToInstance(UsersActivityDto, {
            userIds: Array.from({ length: 1001 }, (_, i) => uuid(i)),
        });
        const invalid = plainToInstance(UsersActivityDto, { userIds: ['not-a-uuid'] });
        expect(await validate(tooMany)).not.toHaveLength(0);
        expect(await validate(invalid)).not.toHaveLength(0);
    });
});
