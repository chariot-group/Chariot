import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { ParseMongoIdPipe } from '@/common/pipes/parse-mong-id.pipe';
import { ProblemDetailsDto } from '@/common/dtos/errors.dto';
import { IResponse } from '@/common/dtos/reponse.dto';
import { Character } from '@/resources/character/core/schemas/character.schema';
import {
  LevelUpDraftView,
  LevelUpService,
  LevelUpStatus,
} from '@/resources/character/player/level-up/level-up.service';
import { SaveLevelUpDraftDto } from '@/resources/character/player/level-up/dto/save-level-up-draft.dto';
import { ApplyLevelUpDto } from '@/resources/character/player/level-up/dto/apply-level-up.dto';

type AuthRequest = { user: { keycloakId: string } };

/**
 * Level-up draft of a player character, reserved to its owner.
 * @see FR-character-level-up-draft
 */
@Controller('characters/players/:id')
@ApiParam({ name: 'id', type: String, description: 'Player ID' })
@ApiResponse({
  status: 403,
  description: 'Not the owner',
  type: ProblemDetailsDto,
})
@ApiResponse({
  status: 404,
  description: 'Player not found',
  type: ProblemDetailsDto,
})
export class LevelUpController {
  constructor(private readonly levelUpService: LevelUpService) {}

  @ApiOperation({
    summary: 'Stored builder answers, level-up availability and draft',
  })
  @Get('level-up')
  getStatus(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Req() request: AuthRequest,
  ): Promise<IResponse<LevelUpStatus>> {
    return this.levelUpService.getStatus(id, request.user.keycloakId);
  }

  @ApiOperation({ summary: 'Save the level-up draft (next level only)' })
  @ApiResponse({
    status: 409,
    description: 'Level-up unavailable',
    type: ProblemDetailsDto,
  })
  @Put('level-up/draft')
  saveDraft(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Body() dto: SaveLevelUpDraftDto,
    @Req() request: AuthRequest,
  ): Promise<IResponse<LevelUpDraftView>> {
    return this.levelUpService.saveDraft(id, request.user.keycloakId, dto);
  }

  @ApiOperation({ summary: 'Delete the level-up draft' })
  @Delete('level-up/draft')
  deleteDraft(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Req() request: AuthRequest,
  ): Promise<IResponse<null>> {
    return this.levelUpService.deleteDraft(id, request.user.keycloakId);
  }

  @ApiOperation({ summary: 'Apply the level-up draft to the sheet' })
  @ApiResponse({
    status: 409,
    description: 'Stale draft',
    type: ProblemDetailsDto,
  })
  @Post('level-up')
  apply(
    @Param('id', ParseMongoIdPipe) id: Types.ObjectId,
    @Body() dto: ApplyLevelUpDto,
    @Req() request: AuthRequest,
  ): Promise<IResponse<Character>> {
    return this.levelUpService.apply(id, request.user.keycloakId, dto);
  }
}
