import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useT } from '../i18n/translate';

/** On this device, set once the person has picked how to add from the button's first menu. */
export const ADD_CHOSEN_KEY = 'pennypeak.addChosen';

function chosenBefore(): boolean {
  try {
    return window.localStorage.getItem(ADD_CHOSEN_KEY) !== null;
  } catch {
    return true;
  }
}

function rememberChoice() {
  try {
    window.localStorage.setItem(ADD_CHOSEN_KEY, '1');
  } catch {
    // Not remembered: the small menu shows again next time.
  }
}

const buttonClass =
  'pp-fab fixed right-4 bottom-[68px] z-30 flex size-[70px] items-center justify-center rounded-full bg-emerald-700 text-white shadow-lg hover:bg-emerald-800 lg:right-8 lg:bottom-8';

/**
 * The big green button. It opens the camera to scan a bill; the very first time it asks instead
 * whether to scan or type, so a new person is not met by a camera permission prompt unasked.
 */
export function AddButton({ icon }: { icon: ReactNode }) {
  const { t } = useT();
  const [firstTime, setFirstTime] = useState(() => !chosenBefore());
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    if (!menu) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  if (!firstTime) {
    return (
      <Link to="/bills/scan" aria-label={t('scan.fab')} className={buttonClass}>
        {icon}
      </Link>
    );
  }

  const pick = () => {
    rememberChoice();
    setMenu(false);
    setFirstTime(false);
  };
  const option =
    'flex min-h-12 items-center rounded-xl px-4 text-base font-medium text-gray-900 hover:bg-gray-100';

  return (
    <>
      {menu && (
        <div
          role="dialog"
          aria-label={t('add.title')}
          className="fixed right-4 bottom-[150px] z-40 w-64 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg lg:right-8 lg:bottom-[110px]"
        >
          <p className="px-4 pt-2 pb-1 text-sm text-gray-600">{t('add.title')}</p>
          <Link to="/bills/scan" onClick={pick} className={option}>
            {t('scan.fab')}
          </Link>
          <Link to="/expenses/new" onClick={pick} className={option}>
            {t('add.type')}
          </Link>
        </div>
      )}
      <button
        type="button"
        aria-label={t('add.title')}
        aria-expanded={menu}
        onClick={() => setMenu((value) => !value)}
        className={buttonClass}
      >
        {icon}
      </button>
    </>
  );
}
