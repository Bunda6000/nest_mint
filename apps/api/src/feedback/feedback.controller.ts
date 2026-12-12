import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  StreamableFile,
} from '@nestjs/common';
import { type FeedbackData, type FeedbackResponse, feedbackSchema } from '@pennypeak/shared';
import type { Request } from 'express';
import { type AuthenticatedUser, CurrentUser } from '../auth/current-user.decorator.js';
import { Public } from '../auth/public.decorator.js';
import { ApiException } from '../common/api.exception.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { ErrorCode } from '@pennypeak/shared';
import { FeedbackService } from './feedback.service.js';

/** Where this API is reached from, so an email can link back to it. */
function apiBase(request: Request): string {
  const host = request.get('host') ?? '';
  const scheme = /^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https';
  return host ? `${scheme}://${host}/api/v1` : '';
}

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  /** Signed-in users only: it keeps spam out and tells the owner who to answer. */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Body(new ZodValidationPipe<FeedbackData>(feedbackSchema)) body: FeedbackData,
  ): Promise<FeedbackResponse> {
    return this.feedback.submit(user.id, body, apiBase(request));
  }

  /** Opened from the link in the owner's email. Public, but the token cannot be guessed. */
  @Public()
  @Get('attachments/:token')
  @Header('Content-Type', 'image/jpeg')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cache-Control', 'private, max-age=3600')
  async attachment(@Param('token') token: string): Promise<StreamableFile> {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
      throw new ApiException(HttpStatus.NOT_FOUND, ErrorCode.NotFound, 'Picture not found.');
    }
    return new StreamableFile(await this.feedback.attachment(token));
  }
}
