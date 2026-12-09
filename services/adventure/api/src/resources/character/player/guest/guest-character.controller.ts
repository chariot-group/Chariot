import { Body, Controller, Get, Headers, Post, Put, Req } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '@/common/decorators/public.decorator';
import { ProblemDetailsDto } from '@/common/dtos/errors.dto';
import { IResponse } from '@/common/dtos/reponse.dto';
import { CreatePlayerDto } from '@/resources/character/player/dto/create-player.dto';
import { Player } from '@/resources/character/player/schemas/player.schema';
import {
  GuestCharacterService,
  GuestCharacterView,
} from '@/resources/character/player/guest/guest-character.service';
import { GUEST_TOKEN_HEADER } from '@/resources/character/player/guest/guest-token';

type AuthRequest = { user: { keycloakId: string } };

const tokenHeader = ApiHeader({
  name: GUEST_TOKEN_HEADER,
  required: true,
  description:
    'Link token of the guest sheet (sent as a header so it never appears in URLs, logs or metrics)',
});
const notFound = ApiResponse({
  status: 404,
  description: 'Unknown guest sheet',
  type: ProblemDetailsDto,
});
const conflict = ApiResponse({
  status: 409,
  description: 'Guest sheet already saved to an account',
  type: ProblemDetailsDto,
});
const invalid = ApiResponse({
  status: 400,
  description: 'Invalid sheet',
  type: ProblemDetailsDto,
});

/**
 * Player sheets built without an account, reachable by their link token.
 * @see FR-character-builder-guest
 */
@ApiTags('guest-characters')
@Controller('guest-characters')
export class GuestCharacterController {
  constructor(private readonly guestService: GuestCharacterService) {}

  @Post()
  @Public()
  @ApiOperation({
    summary: 'Store a guest sheet (no account); returns its link token once',
  })
  @invalid
  @ApiResponse({
    status: 413,
    description: 'Sheet too large',
    type: ProblemDetailsDto,
  })
  create(
    @Body() dto: CreatePlayerDto,
  ): Promise<IResponse<GuestCharacterView & { token: string }>> {
    return this.guestService.create(dto);
  }

  @Get('current')
  @Public()
  @tokenHeader
  @ApiOperation({
    summary:
      'Guest sheet of the token: the sheet while unsaved, the character once saved, or deleted',
  })
  @notFound
  find(
    @Headers(GUEST_TOKEN_HEADER) token: string,
  ): Promise<IResponse<GuestCharacterView>> {
    return this.guestService.findByToken(token);
  }

  @Put('current')
  @Public()
  @tokenHeader
  @ApiOperation({
    summary: 'Replace the guest sheet (refused once saved to an account)',
  })
  @invalid
  @notFound
  @conflict
  update(
    @Headers(GUEST_TOKEN_HEADER) token: string,
    @Body() dto: CreatePlayerDto,
  ): Promise<IResponse<GuestCharacterView>> {
    return this.guestService.update(token, dto);
  }

  @Post('current/save')
  @tokenHeader
  @ApiOperation({
    summary:
      'Save the guest sheet to the signed-in account (creates the Player once)',
  })
  @invalid
  @notFound
  @conflict
  save(
    @Headers(GUEST_TOKEN_HEADER) token: string,
    @Body() dto: CreatePlayerDto,
    @Req() request: AuthRequest,
  ): Promise<IResponse<Player>> {
    return this.guestService.saveToAccount(token, dto, request.user.keycloakId);
  }
}
