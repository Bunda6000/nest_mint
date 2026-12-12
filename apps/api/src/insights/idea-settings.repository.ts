import type { IdeaSettingsData } from '@pennypeak/shared';

export const IDEA_SETTINGS_REPOSITORY = Symbol('IDEA_SETTINGS_REPOSITORY');

export interface IdeaSettingsRepository {
  /** The saved settings, or the defaults (balanced, nothing excluded) when none were saved. */
  get(userId: string): Promise<IdeaSettingsData>;
  /**
   * Saves the settings in one go. Categories that are not this user's are ignored, so another
   * person's category can never be listed. Returns what was stored.
   */
  save(userId: string, settings: IdeaSettingsData): Promise<IdeaSettingsData>;
}
