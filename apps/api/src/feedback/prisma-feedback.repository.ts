import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { FeedbackRepository, NewFeedback, SavedFeedback } from './feedback.repository.js';

@Injectable()
export class PrismaFeedbackRepository implements FeedbackRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(feedback: NewFeedback): Promise<SavedFeedback> {
    const { attachments, ...fields } = feedback;
    const tokens = attachments.map(() => randomBytes(24).toString('base64url'));
    const row = await this.prisma.feedback.create({
      data: {
        ...fields,
        attachments: {
          create: attachments.map((data, index) => ({
            userId: fields.userId,
            token: tokens[index]!,
            data: new Uint8Array(data),
          })),
        },
      },
      select: { id: true, createdAt: true, user: { select: { email: true } } },
    });
    return {
      id: row.id,
      createdAt: row.createdAt,
      userEmail: row.user.email,
      attachmentTokens: tokens,
    };
  }

  async findAttachment(token: string): Promise<Buffer | null> {
    const row = await this.prisma.feedbackAttachment.findUnique({
      where: { token },
      select: { data: true },
    });
    return row ? Buffer.from(row.data) : null;
  }

  countSince(userId: string, since: Date): Promise<number> {
    return this.prisma.feedback.count({ where: { userId, createdAt: { gte: since } } });
  }
}
