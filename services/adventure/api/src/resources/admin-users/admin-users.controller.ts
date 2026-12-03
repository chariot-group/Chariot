import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { IsAdmin } from '@/common/decorators/is-admin.decorator';
import { AdminUsersService } from '@/resources/admin-users/admin-users.service';
import {
  DIRECTORY_SORT_FIELDS,
  parseDirectoryQuery,
} from '@/resources/admin-users/admin-users.utils';

/**
 * Read-only user directory of the admin client.
 * @see FR-admin-user-directory
 */
@ApiTags('Users (Admin)')
@IsAdmin()
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  @ApiOperation({
    summary: '[Admin] Annuaire utilisateurs (Keycloak + compte Chariot)',
  })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'verified', required: false, enum: ['all', 'yes', 'no'] })
  @ApiQuery({ name: 'newsletter', required: false, enum: ['all', 'yes', 'no'] })
  @ApiQuery({ name: 'sort', required: false, enum: DIRECTORY_SORT_FIELDS })
  @ApiQuery({ name: 'order', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Page de l’annuaire' })
  @ApiResponse({ status: 403, description: 'Accès admin requis' })
  @ApiResponse({ status: 502, description: 'Keycloak indisponible' })
  async list(@Query() query: Record<string, unknown>) {
    const page = await this.adminUsersService.list(parseDirectoryQuery(query));
    return { message: 'Admin user directory', ...page };
  }

  @Get('newsletter-export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: '[Admin] Export CSV des inscrits newsletter' })
  @ApiResponse({ status: 200, description: 'CSV (UTF-8 BOM, séparateur ;)' })
  @ApiResponse({ status: 403, description: 'Accès admin requis' })
  @ApiResponse({ status: 502, description: 'Keycloak indisponible' })
  async newsletterExport(): Promise<string> {
    return this.adminUsersService.newsletterCsv();
  }

  @Get(':keycloakId')
  @ApiOperation({ summary: '[Admin] Détail d’un utilisateur' })
  @ApiResponse({ status: 200, description: 'Détail utilisateur' })
  @ApiResponse({ status: 403, description: 'Accès admin requis' })
  @ApiResponse({ status: 404, description: 'Utilisateur introuvable' })
  async detail(@Param('keycloakId', new ParseUUIDPipe()) keycloakId: string) {
    const data = await this.adminUsersService.detail(keycloakId);
    return { message: 'Admin user detail', data };
  }
}
