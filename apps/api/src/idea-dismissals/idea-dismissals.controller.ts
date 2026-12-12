import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Put } from '@nestjs/common';
import {
  type DismissedIdeasData,
  type DismissedIdeasResponse,
  dismissedIdeasSchema,
} from '@pennypeak/shared';
import { type AuthenticatedUser, CurrentUser } from '../auth/current-user.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { IdeaDismissalsService } from './idea-dismissals.service.js';

@Controller('coach/dismissed-ideas')
export class IdeaDismissalsController {
  constructor(private readonly dismissals: IdeaDismissalsService) {}

  @Get()
  async list(@CurrentUser() user: AuthenticatedUser): Promise<DismissedIdeasResponse> {
    return { ids: await this.dismissals.list(user.id) };
  }

  /** Marks ideas "Not now". Safe to repeat. */
  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  async add(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe<DismissedIdeasData>(dismissedIdeasSchema)) body: DismissedIdeasData,
  ): Promise<void> {
    await this.dismissals.add(user.id, body.ids);
  }

  /** Brings ideas back (the Undo after "Not now"). */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe<DismissedIdeasData>(dismissedIdeasSchema)) body: DismissedIdeasData,
  ): Promise<void> {
    await this.dismissals.remove(user.id, body.ids);
  }
}
