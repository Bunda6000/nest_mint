import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { FeedbackRepository, NewFeedback, SavedFeedback } from './feedback.repository.js';

@Injectable()
export class PrismaFeedbackRepository implements FeedbackRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(feedback: NewFeedback): Promise<SavedFeedback> {
    const row = await this.prisma.feedback.create({
      data: feedback,
      select: { id: true, createdAt: true, user: { select: { email: true } } },
    });
    return { id: row.id, createdAt: row.createdAt, userEmail: row.user.email };
  }

  countSince(userId: string, since: Date): Promise<number> {
    return this.prisma.feedback.count({ where: { userId, createdAt: { gte: since } } });
  }
}
