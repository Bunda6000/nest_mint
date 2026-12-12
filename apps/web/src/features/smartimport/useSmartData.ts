import type {
  CategoriesResponse,
  CategoryGroupResponse,
  CategoryResponse,
  MerchantRuleResponse,
  MerchantRulesResponse,
} from '@pennypeak/shared';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../auth/AuthContext';

type Loaded =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      allGroups: CategoryGroupResponse[];
      rules: ReadonlyMap<string, MerchantRuleResponse>;
    };

export type SmartData =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      /** Groups that have at least one category, for choosing one. */
      groups: CategoryGroupResponse[];
      /** Every group, including empty ones, for choosing where a new category goes. */
      allGroups: CategoryGroupResponse[];
      rules: ReadonlyMap<string, MerchantRuleResponse>;
      /** Creates a category in a group and makes it available straight away. */
      addCategory: (groupId: string, name: string) => Promise<CategoryResponse>;
    };

/** The person's categories and what the app has learned so far, loaded once per page. */
export function useSmartData(): SmartData {
  const { authedGet, authedSend } = useAuth();
  const [data, setData] = useState<Loaded>({ status: 'loading' });
  useEffect(() => {
    let active = true;
    Promise.all([
      authedGet<CategoriesResponse>('/categories'),
      authedGet<MerchantRulesResponse>('/smart-import/rules'),
    ])
      .then(([categories, learned]) => {
        if (!active) return;
        setData({
          status: 'ready',
          allGroups: categories.groups,
          rules: new Map(learned.rules.map((r) => [r.key, r])),
        });
      })
      .catch(() => active && setData({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet]);

  const addCategory = useCallback(
    async (groupId: string, name: string) => {
      const created = await authedSend<CategoryResponse>('POST', '/categories', { groupId, name });
      setData((d) =>
        d.status !== 'ready'
          ? d
          : {
              ...d,
              allGroups: d.allGroups.map((g) =>
                g.id === groupId ? { ...g, categories: [...g.categories, created] } : g,
              ),
            },
      );
      return created;
    },
    [authedSend],
  );

  return useMemo<SmartData>(
    () =>
      data.status !== 'ready'
        ? data
        : {
            status: 'ready',
            groups: data.allGroups.filter((g) => g.categories.length > 0),
            allGroups: data.allGroups,
            rules: data.rules,
            addCategory,
          },
    [data, addCategory],
  );
}
