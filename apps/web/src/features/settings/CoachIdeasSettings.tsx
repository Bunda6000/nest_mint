import {
  type CategoriesResponse,
  type CategoryResponse,
  IDEA_LEVELS,
  type IdeaLevel,
  type IdeaSettingsResponse,
  type SavingsIdeasResponse,
} from '@pennypeak/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { MultiSelect } from '../../components/MultiSelect';
import { useT } from '../../i18n/translate';
import { formatMoney } from '../../money';
import { useAuth } from '../auth/AuthContext';
import { currentMonth } from '../spending/months';

/** The coach's idea settings: how many ideas, and the categories it never suggests cuts in. Saves as you tap. */
export function CoachIdeasSettings() {
  const { authedGet, authedSend } = useAuth();
  const { t, category } = useT();
  const { hash } = useLocation();
  const section = useRef<HTMLElement>(null);
  const [settings, setSettings] = useState<IdeaSettingsResponse | null>(null);
  const [ideas, setIdeas] = useState<SavingsIdeasResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [problem, setProblem] = useState<'load' | 'save' | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadIdeas = useCallback(
    () => authedGet<SavingsIdeasResponse>(`/insights/ideas?month=${currentMonth()}`).then(setIdeas),
    [authedGet],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      authedGet<IdeaSettingsResponse>('/insights/settings'),
      authedGet<SavingsIdeasResponse>(`/insights/ideas?month=${currentMonth()}`),
      authedGet<CategoriesResponse>('/categories'),
    ])
      .then(([loadedSettings, loadedIdeas, loadedCategories]) => {
        if (!active) return;
        setSettings(loadedSettings);
        setIdeas(loadedIdeas);
        setCategories(
          loadedCategories.groups.flatMap((g) => g.categories).filter((c) => !c.archived),
        );
      })
      .catch(() => active && setProblem('load'));
    return () => {
      active = false;
    };
  }, [authedGet]);

  useEffect(() => {
    if (hash === '#coach-ideas' && settings) section.current?.scrollIntoView?.({ block: 'start' });
  }, [hash, settings]);

  async function save(next: IdeaSettingsResponse) {
    const before = settings;
    setSettings(next);
    setSaving(true);
    setSaved(false);
    setProblem(null);
    try {
      setSettings(await authedSend<IdeaSettingsResponse>('PUT', '/insights/settings', next));
      setSaved(true);
      // The counts and examples follow the new choice.
      await loadIdeas().catch(() => undefined);
    } catch {
      setSettings(before);
      setProblem('save');
    } finally {
      setSaving(false);
    }
  }

  const countText = (level: IdeaLevel) => {
    const n = ideas?.counts[level];
    if (n === undefined) return '';
    return t(
      n === 0 ? 'coach.set.count.zero' : n === 1 ? 'coach.set.count.one' : 'coach.set.count.other',
      {
        n,
      },
    );
  };

  return (
    <section ref={section} id="coach-ideas" aria-labelledby="coach-ideas-title" className="mt-6">
      <h2 id="coach-ideas-title" className="font-display text-xl font-semibold text-gray-900">
        {t('coach.set.title')}
      </h2>
      <p className="mt-1 text-sm text-gray-600">{t('coach.set.intro')}</p>

      {problem === 'load' && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {t('coach.set.loadError')}
        </p>
      )}

      {settings && (
        <>
          <fieldset className="mt-3" disabled={saving}>
            <legend className="sr-only">{t('coach.set.title')}</legend>
            <div className="flex flex-col gap-2">
              {IDEA_LEVELS.map((level) => (
                <label
                  key={level}
                  className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-gray-200 bg-white px-4 has-checked:border-emerald-700 has-focus-visible:ring-2 has-focus-visible:ring-emerald-500"
                >
                  <input
                    type="radio"
                    name="idea-level"
                    value={level}
                    checked={settings.level === level}
                    onChange={() => void save({ ...settings, level })}
                    className="size-5 shrink-0 accent-emerald-700"
                  />
                  <span className="mr-auto">
                    <span className="block font-medium text-gray-900">
                      {t(`coach.level.${level}`)}
                      {level === 'balanced' && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          {t('coach.set.recommended')}
                        </span>
                      )}
                    </span>
                    {ideas && (
                      <span className="block text-sm text-gray-600">
                        {t('coach.set.hint', { amount: formatMoney(ideas.trimStartMinor[level]) })}
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p aria-live="polite" className="mt-2 text-sm text-gray-700">
            {countText(settings.level)}
          </p>

          {categories.length > 0 && (
            <div className="mt-4">
              <MultiSelect
                label={t('coach.set.never')}
                options={categories.map((c) => ({ value: c.id, label: category(c.name) }))}
                value={settings.excludedCategoryIds}
                onChange={(ids) => void save({ ...settings, excludedCategoryIds: ids })}
                emptyText={t('coach.set.neverNone')}
                manyText={(n) => t('coach.set.neverMany', { n })}
                removeLabel={(name) => t('coach.set.neverRemove', { name })}
                disabled={saving}
              />
            </div>
          )}
        </>
      )}

      <p
        role={problem === 'save' ? 'alert' : 'status'}
        className={`mt-2 min-h-5 text-sm ${problem === 'save' ? 'text-red-700' : 'text-gray-600'}`}
      >
        {problem === 'save' ? t('coach.set.failed') : saved ? t('coach.set.saved') : ''}
      </p>
      <p className="text-xs text-gray-600">{t('coach.set.note')}</p>
    </section>
  );
}
