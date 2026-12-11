import { Link } from 'react-router';
import { Logo } from '../../components/NavIcon';
import { LanguageSwitch } from '../../i18n/LanguageSwitch';

/** The top of the screens anyone can open: the logo, home to the welcome screen, and the language. */
export function PublicHeader() {
  return (
    <header className="mx-auto flex max-w-sm items-center justify-between gap-3 px-4 pt-4 md:mt-12">
      <Link to="/welcome" className="flex items-center gap-2 font-display text-lg font-bold">
        <span aria-hidden="true">
          <Logo size={32} />
        </span>
        PennyPeak
      </Link>
      <LanguageSwitch />
    </header>
  );
}
