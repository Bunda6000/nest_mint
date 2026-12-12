import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/** The most ideas kept per person; older ones drop off, and an idea that old has long since changed. */
const KEEP = 200;

@Injectable()
export class IdeaDismissalsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<string[]> {
    const rows = await this.prisma.ideaDismissal.findMany({
      where: { userId },
      orderBy: { dismissedAt: 'asc' },
      select: { ideaId: true },
    });
    return rows.map((row) => row.ideaId);
  }

  /** Adds ideas; ones already there are left as they are. */
  async add(userId: string, ids: readonly string[]): Promise<void> {
    await this.prisma.ideaDismissal.createMany({
      data: [...new Set(ids)].map((ideaId) => ({ userId, ideaId })),
      skipDuplicates: true,
    });
    const stale = await this.prisma.ideaDismissal.findMany({
      where: { userId },
      orderBy: { dismissedAt: 'desc' },
      skip: KEEP,
      select: { ideaId: true },
    });
    if (stale.length > 0) {
      await this.prisma.ideaDismissal.deleteMany({
        where: { userId, ideaId: { in: stale.map((row) => row.ideaId) } },
      });
    }
  }

  async remove(userId: string, ids: readonly string[]): Promise<void> {
    await this.prisma.ideaDismissal.deleteMany({ where: { userId, ideaId: { in: [...ids] } } });
  }
}
