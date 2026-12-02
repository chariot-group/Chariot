import {
    Body,
    Controller,
    Get,
    HttpCode,
    Param,
    ParseUUIDPipe,
    Post,
    Query,
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiQuery,
} from '@nestjs/swagger';
import { AnalyticsService } from '@/resources/analytics/analytics.service';
import { Period } from '@/resources/analytics/analytics.types';
import { IsAdmin } from '@/common/decorators/is-admin.decorator';
import { UsersActivityDto } from '@/resources/analytics/users-activity.dto';

@ApiTags('Analytics (Admin)')
@IsAdmin()
@Controller('analytics')
export class AnalyticsController {
    constructor(private readonly analyticsService: AnalyticsService) {}

    @Get('business')
    @ApiOperation({
        summary: '[Admin] KPIs business Session (funnel tables, lobby, live)',
    })
    @ApiQuery({
        name: 'period',
        required: false,
        enum: ['daily', 'weekly', 'monthly'],
        example: 'daily',
    })
    @ApiQuery({
        name: 'from',
        required: false,
        type: String,
        example: '2025-01-01',
    })
    @ApiQuery({
        name: 'to',
        required: false,
        type: String,
        example: '2025-12-31',
    })
    @ApiResponse({ status: 200, description: 'KPIs Session' })
    @ApiResponse({ status: 401, description: 'Non authentifié' })
    @ApiResponse({ status: 403, description: 'Accès admin requis' })
    async getBusiness(
        @Query('period') period: Period = 'daily',
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        const fromDate = from ? new Date(from) : undefined;
        const toDate = to ? new Date(`${to}T23:59:59.999Z`) : undefined;
        return this.analyticsService.getBusiness(period, fromDate, toDate);
    }

    /** @see FR-admin-business-kpis (Acquired Accounts Drill-Down) */
    @Post('business/users-activity')
    @HttpCode(200)
    @ApiOperation({ summary: '[Admin] Activité tables lancées par utilisateur (liste des comptes créés)' })
    @ApiResponse({ status: 200, description: 'Activité par utilisateur' })
    @ApiResponse({ status: 400, description: 'Plus de 1000 IDs ou ID invalide' })
    @ApiResponse({ status: 403, description: 'Accès admin requis' })
    async getUsersActivity(@Body() body: UsersActivityDto) {
        return this.analyticsService.getUsersActivity(body.userIds);
    }

    /** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
    @Get('business/sessions')
    @ApiOperation({ summary: '[Admin] Sessions lancées de la période, ou toutes celles d\'un compte (userId)' })
    @ApiQuery({ name: 'from', required: false, type: String, example: '2025-01-01' })
    @ApiQuery({ name: 'to', required: false, type: String, example: '2025-12-31' })
    @ApiQuery({ name: 'userId', required: false, type: String, description: 'Keycloak ID ; ignore la période' })
    @ApiResponse({ status: 200, description: 'Sessions lancées' })
    @ApiResponse({ status: 400, description: 'userId invalide' })
    @ApiResponse({ status: 403, description: 'Accès admin requis' })
    async listSessions(
        @Query('from') from?: string,
        @Query('to') to?: string,
        @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string,
    ) {
        return this.analyticsService.listLaunchedSessions({
            from: from ? new Date(from) : undefined,
            to: to ? new Date(`${to}T23:59:59.999Z`) : undefined,
            userId,
        });
    }

    /** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
    @Get('business/sessions/:id')
    @ApiOperation({ summary: '[Admin] Détail d\'une session lancée (membres, rôles, personnages, wheels, durée)' })
    @ApiResponse({ status: 200, description: 'Détail de la session' })
    @ApiResponse({ status: 403, description: 'Accès admin requis' })
    @ApiResponse({ status: 404, description: 'Session inconnue ou jamais lancée' })
    async getSession(@Param('id', new ParseUUIDPipe()) id: string) {
        return this.analyticsService.getLaunchedSession(id);
    }
}
