import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useT } from '../../i18n/translate';

const ITEMS = [
  { to: '/expenses/new', label: 'bills.add.expense' },
  { to: '/bills?tab=recurring', label: 'bills.add.bill' },
  { to: '/bills/scan', label: 'bills.add.scan' },
  { to: '/bills/import', label: 'bills.add.import' },
] as const;

/** One "Add" button for everything that puts money into the app: an expense, a bill, a scan, a bank file. */
export function AddMenu() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="min-h-11 rounded-xl bg-emerald-700 px-4 text-sm font-medium text-white shadow-sm hover:bg-emerald-800"
      >
        + {t('bills.add')}
      </button>
      {open && (
        <ul
          role="menu"
          className="absolute right-0 z-20 mt-2 w-64 overflow-hidden rounded-2xl border border-gray-200 bg-white py-1 shadow-lg"
        >
          {ITEMS.map((item) => (
            <li key={item.to} role="none">
              <Link
                role="menuitem"
                to={item.to}
                onClick={() => setOpen(false)}
                className="block px-4 py-3 text-sm hover:bg-emerald-50"
              >
                {t(item.label)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
