import {
    Body,
    Controller,
    Get,
    HttpCode,
    Post,
    Query,
    Logger,
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiQuery,
} from '@nestjs/swagger';
import { AnalyticsService, Period } from '@/resources/analytics/analytics.service';
import { IsAdmin } from '@/common/decorators/is-admin.decorator';
import { UsersActivityDto } from '@/resources/analytics/users-activity.dto';

@ApiTags('Analytics (Admin)')
@IsAdmin()
@Controller('analytics')
export class AnalyticsController {
    constructor(private readonly analyticsService: AnalyticsService) { }

    private readonly logger = new Logger(AnalyticsController.name);

    @Get('dashboard')
    @ApiOperation({ summary: '[Admin] Données du tableau de bord (KPIs, revenus, affiliations, promos)' })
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
        description: 'Date de début ISO 8601 (ex: 2025-01-01)',
        example: '2025-01-01',
    })
    @ApiQuery({
        name: 'to',
        required: false,
        type: String,
        description: 'Date de fin ISO 8601 (ex: 2025-12-31)',
        example: '2025-12-31',
    })
    @ApiResponse({ status: 200, description: 'Données du dashboard' })
    @ApiResponse({ status: 401, description: 'Non authentifié' })
    @ApiResponse({ status: 403, description: 'Accès admin requis' })
    async getDashboard(
        @Query('period') period: Period = 'daily',
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        const fromDate = from ? new Date(from) : undefined;
        // Ensure the `to` date covers the entire day (23:59:59.999) so that
        // payments made on the boundary day are not excluded.
        const toDate = to ? new Date(`${to}T23:59:59.999Z`) : undefined;
        return this.analyticsService.getDashboard(period, fromDate, toDate);
    }

    @Get('business')
    @ApiOperation({ summary: '[Admin] KPIs business paiement (conversion, repeat, parrainage)' })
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
        description: 'Date de début ISO 8601 (ex: 2025-01-01)',
        example: '2025-01-01',
    })
    @ApiQuery({
        name: 'to',
        required: false,
        type: String,
        description: 'Date de fin ISO 8601 (ex: 2025-12-31)',
        example: '2025-12-31',
    })
    @ApiResponse({ status: 200, description: 'KPIs business paiement' })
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
    @ApiOperation({ summary: '[Admin] Activité achats par utilisateur (liste des comptes créés)' })
    @ApiResponse({ status: 200, description: 'Activité par utilisateur' })
    @ApiResponse({ status: 400, description: 'Plus de 1000 IDs ou ID invalide' })
    @ApiResponse({ status: 403, description: 'Accès admin requis' })
    async getUsersActivity(@Body() body: UsersActivityDto) {
        return this.analyticsService.getUsersActivity(body.userIds);
    }
}
