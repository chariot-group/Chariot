import {
  Body,
  Controller,
  Get,
  HttpCode,
  ParseBoolPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { AnalyticsService } from '@/resources/analytics/analytics.service';
import { Period } from '@/resources/analytics/analytics.types';
import { IsAdmin } from '@/common/decorators/is-admin.decorator';
import { AdminLookupDto } from '@/resources/analytics/admin-lookup.dto';

@ApiTags('Analytics (Admin)')
@IsAdmin()
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('business')
  @ApiOperation({
    summary:
      '[Admin] KPIs business Adventure (funnel acquisition, économie wheels, contenu)',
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
  @ApiResponse({ status: 200, description: 'KPIs Adventure' })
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
  @Get('business/accounts')
  @ApiOperation({
    summary:
      '[Admin] Comptes créés sur la période (liste complète, identité Keycloak)',
  })
  @ApiQuery({ name: 'from', required: false, type: String })
  @ApiQuery({ name: 'to', required: false, type: String })
  @ApiQuery({
    name: 'includeDeleted',
    required: false,
    type: Boolean,
    description: 'Inclure les comptes supprimés dans Keycloak (défaut : false)',
  })
  @ApiResponse({ status: 200, description: 'Comptes créés' })
  @ApiResponse({ status: 401, description: 'Non authentifié' })
  @ApiResponse({ status: 403, description: 'Accès admin requis' })
  async getAccounts(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('includeDeleted', new ParseBoolPipe({ optional: true }))
    includeDeleted?: boolean,
  ) {
    const fromDate = from ? new Date(from) : undefined;
    const toDate = to ? new Date(`${to}T23:59:59.999Z`) : undefined;
    return this.analyticsService.getAccounts(
      fromDate,
      toDate,
      includeDeleted ?? false,
    );
  }

  /** @see FR-admin-business-kpis (Launched Sessions Drill-Down) */
  @Post('business/lookup')
  @HttpCode(200)
  @ApiOperation({
    summary:
      '[Admin] Résout pseudos, noms de personnages et de campagnes par ID',
  })
  @ApiResponse({ status: 200, description: 'Noms résolus' })
  @ApiResponse({ status: 400, description: 'Plus de 1000 IDs ou ID invalide' })
  @ApiResponse({ status: 403, description: 'Accès admin requis' })
  async lookup(@Body() body: AdminLookupDto) {
    return this.analyticsService.lookup(body);
  }
}
