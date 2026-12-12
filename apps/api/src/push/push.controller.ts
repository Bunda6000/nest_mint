import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  type PushConfigResponse,
  type PushSubscribeData,
  type PushUnsubscribeData,
  pushSubscribeSchema,
  pushUnsubscribeSchema,
} from '@pennypeak/shared';
import { type AuthenticatedUser, CurrentUser } from '../auth/current-user.decorator.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PushService } from './push.service.js';

@Controller('push')
export class PushController {
  constructor(private readonly push: PushService) {}

  /** The public key the browser needs, and whether this person already has a device subscribed. */
  @Get('config')
  config(@CurrentUser() user: AuthenticatedUser): Promise<PushConfigResponse> {
    return this.push.config(user.id);
  }

  @Post('subscriptions')
  @HttpCode(HttpStatus.NO_CONTENT)
  async subscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe<PushSubscribeData>(pushSubscribeSchema)) body: PushSubscribeData,
  ): Promise<void> {
    await this.push.subscribe(user.id, body);
  }

  @Delete('subscriptions')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unsubscribe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe<PushUnsubscribeData>(pushUnsubscribeSchema))
    body: PushUnsubscribeData,
  ): Promise<void> {
    await this.push.unsubscribe(user.id, body.endpoint);
  }

  /** Sends a test notification to the person's own devices. */
  @Post('test')
  @HttpCode(HttpStatus.OK)
  async test(@CurrentUser() user: AuthenticatedUser): Promise<{ delivered: number }> {
    return { delivered: await this.push.test(user.id) };
  }
}
