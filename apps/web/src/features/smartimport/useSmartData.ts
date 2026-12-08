import type {
  CategoriesResponse,
  CategoryGroupResponse,
  MerchantRuleResponse,
  MerchantRulesResponse,
} from '@pennypeak/shared';
import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';

export type SmartData =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      groups: CategoryGroupResponse[];
      rules: ReadonlyMap<string, MerchantRuleResponse>;
    };

/** The person's categories and what the app has learned so far, loaded once per page. */
export function useSmartData(): SmartData {
  const { authedGet } = useAuth();
  const [data, setData] = useState<SmartData>({ status: 'loading' });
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
          groups: categories.groups.filter((g) => g.categories.length > 0),
          rules: new Map(learned.rules.map((r) => [r.key, r])),
        });
      })
      .catch(() => active && setData({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [authedGet]);
  return data;
}
