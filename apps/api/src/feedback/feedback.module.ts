import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { Clock } from '../common/clock.js';
import { FeedbackController } from './feedback.controller.js';
import { FEEDBACK_REPOSITORY } from './feedback.repository.js';
import { FeedbackService } from './feedback.service.js';
import { PrismaFeedbackRepository } from './prisma-feedback.repository.js';

@Module({
  // AuthModule hands over the email sender, so mail is set up in one place.
  imports: [AuthModule],
  controllers: [FeedbackController],
  providers: [
    FeedbackService,
    Clock,
    { provide: FEEDBACK_REPOSITORY, useClass: PrismaFeedbackRepository },
  ],
})
export class FeedbackModule {}
