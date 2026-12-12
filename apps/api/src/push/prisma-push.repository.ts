import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PushRepository, StoredSubscription } from './push.repository.js';

const toStored = (row: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  language: string;
}): StoredSubscription => ({
  userId: row.userId,
  endpoint: row.endpoint,
  p256dh: row.p256dh,
  auth: row.auth,
  language: row.language,
});

@Injectable()
export class PrismaPushRepository implements PushRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(userId: string, s: Omit<StoredSubscription, 'userId'>): Promise<void> {
    await this.prisma.pushSubscription.upsert({
      where: { endpoint: s.endpoint },
      create: {
        userId,
        endpoint: s.endpoint,
        p256dh: s.p256dh,
        auth: s.auth,
        language: s.language,
      },
      update: { userId, p256dh: s.p256dh, auth: s.auth, language: s.language },
    });
  }

  async remove(userId: string, endpoint: string): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { userId, endpoint } });
  }

  async removeEndpoint(endpoint: string): Promise<void> {
    await this.prisma.pushSubscription.deleteMany({ where: { endpoint } });
  }

  async listForUser(userId: string): Promise<StoredSubscription[]> {
    const rows = await this.prisma.pushSubscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toStored);
  }

  async listAll(): Promise<StoredSubscription[]> {
    const rows = await this.prisma.pushSubscription.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(toStored);
  }
}
