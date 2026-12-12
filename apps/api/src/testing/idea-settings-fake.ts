import type { IdeaSettingsData } from '@pennypeak/shared';
import type { IdeaSettingsRepository } from '../insights/idea-settings.repository.js';

/** Keeps each user's idea settings apart. Every category id is accepted, as the fake knows no categories. */
export class InMemoryIdeaSettings implements IdeaSettingsRepository {
  private readonly byUser = new Map<string, IdeaSettingsData>();

  async get(userId: string): Promise<IdeaSettingsData> {
    const saved = this.byUser.get(userId);
    return saved
      ? { level: saved.level, excludedCategoryIds: [...saved.excludedCategoryIds] }
      : { level: 'balanced', excludedCategoryIds: [] };
  }

  async save(userId: string, settings: IdeaSettingsData): Promise<IdeaSettingsData> {
    this.byUser.set(userId, {
      level: settings.level,
      excludedCategoryIds: [...new Set(settings.excludedCategoryIds)].sort(),
    });
    return this.get(userId);
  }
}
