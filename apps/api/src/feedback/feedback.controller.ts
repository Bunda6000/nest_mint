import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { type FeedbackData, type FeedbackResponse, feedbackSchema } from '@pennypeak/shared';
import { type AuthenticatedUser, CurrentUser } from '../auth/current-user.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { FeedbackService } from './feedback.service.js';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  /** Signed-in users only: it keeps spam out and tells the owner who to answer. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe<FeedbackData>(feedbackSchema)) body: FeedbackData,
  ): Promise<FeedbackResponse> {
    return this.feedback.submit(user.id, body);
  }
}
