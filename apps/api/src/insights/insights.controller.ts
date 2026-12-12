import { Body, Controller, Get, Put, Query } from '@nestjs/common';
import {
  type HistoryResponse,
  type IdeaSettingsData,
  type IdeaSettingsResponse,
  ideaSettingsSchema,
  type MonthBreakdownResponse,
  type SavingsIdeasResponse,
} from '@pennypeak/shared';
import { type AuthenticatedUser, CurrentUser } from '../auth/current-user.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { parseMonthQuery } from '../common/month-query.js';
import { InsightsService } from './insights.service.js';

@Controller('insights')
export class InsightsController {
  constructor(private readonly insights: InsightsService) {}

  /** `?month=2026-11` is required. */
  @Get('breakdown')
  breakdown(
    @CurrentUser() user: AuthenticatedUser,
    @Query('month') month?: unknown,
  ): Promise<MonthBreakdownResponse> {
    return this.insights.breakdown(user.id, parseMonthQuery(month));
  }

  /** `?month=2026-11` is the last of the twelve months. Required. */
  @Get('history')
  history(
    @CurrentUser() user: AuthenticatedUser,
    @Query('month') month?: unknown,
  ): Promise<HistoryResponse> {
    return this.insights.history(user.id, parseMonthQuery(month));
  }

  /** `?month=2026-11` is the running month; the six months before it are analysed. Required. */
  @Get('ideas')
  ideas(
    @CurrentUser() user: AuthenticatedUser,
    @Query('month') month?: unknown,
  ): Promise<SavingsIdeasResponse> {
    return this.insights.ideas(user.id, parseMonthQuery(month));
  }

  /** How many ideas the coach shows and the categories it never suggests cuts in. */
  @Get('settings')
  settings(@CurrentUser() user: AuthenticatedUser): Promise<IdeaSettingsResponse> {
    return this.insights.ideaSettings(user.id);
  }

  @Put('settings')
  saveSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(ideaSettingsSchema)) body: IdeaSettingsData,
  ): Promise<IdeaSettingsResponse> {
    return this.insights.saveIdeaSettings(user.id, body);
  }
}
