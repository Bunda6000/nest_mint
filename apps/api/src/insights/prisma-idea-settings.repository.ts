import { Injectable } from '@nestjs/common';
import type { IdeaLevel, IdeaSettingsData } from '@pennypeak/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import type { IdeaSettingsRepository } from './idea-settings.repository.js';

@Injectable()
export class PrismaIdeaSettingsRepository implements IdeaSettingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<IdeaSettingsData> {
    const [setting, exclusions] = await Promise.all([
      this.prisma.coachSetting.findUnique({ where: { userId } }),
      this.prisma.ideaExclusion.findMany({ where: { userId }, select: { categoryId: true } }),
    ]);
    return {
      level: (setting?.ideaLevel as IdeaLevel | undefined) ?? 'balanced',
      excludedCategoryIds: exclusions.map((e) => e.categoryId).sort(),
    };
  }

  async save(userId: string, settings: IdeaSettingsData): Promise<IdeaSettingsData> {
    const wanted = [...new Set(settings.excludedCategoryIds)];
    await this.prisma.$transaction(async (tx) => {
      const owned = wanted.length
        ? await tx.category.findMany({
            where: { userId, id: { in: wanted } },
            select: { id: true },
          })
        : [];
      await tx.coachSetting.upsert({
        where: { userId },
        create: { userId, ideaLevel: settings.level },
        update: { ideaLevel: settings.level },
      });
      await tx.ideaExclusion.deleteMany({ where: { userId } });
      if (owned.length) {
        await tx.ideaExclusion.createMany({
          data: owned.map((c) => ({ userId, categoryId: c.id })),
        });
      }
    });
    return this.get(userId);
  }
}
