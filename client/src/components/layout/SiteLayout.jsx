import { LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../i18n/LanguageContext.jsx';
import { ButtonLink } from '../ui/Button.jsx';
import { Logo } from '../ui/Layout.jsx';
import { LanguageSwitcher } from './LanguageSwitcher.jsx';
import { NotificationBell } from './NotificationBell.jsx';

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-800' : 'text-ink-soft hover:bg-black/[0.04] hover:text-ink'
  }`;

function CitizenNav({ onNavigate }) {
  const { t } = useI18n();
  return (
    <>
      <NavLink to="/citizen" end className={navLinkClass} onClick={onNavigate}>
        {t('nav.dashboard')}
      </NavLink>
      <NavLink to="/citizen/report" className={navLinkClass} onClick={onNavigate}>
        {t('nav.report')}
      </NavLink>
      <NavLink to="/citizen/complaints" end className={navLinkClass} onClick={onNavigate}>
        {t('nav.myComplaints')}
      </NavLink>
      <NavLink to="/citizen/track" className={navLinkClass} onClick={onNavigate}>
        {t('nav.track')}
      </NavLink>
    </>
  );
}

/** Header + content shell for public and citizen pages. */
export function SiteLayout() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isCitizen = user?.role === 'citizen';
  const homeLink = isCitizen ? '/citizen' : user?.role === 'admin' ? '/admin' : '/';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-15 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to={homeLink} className="shrink-0" aria-label="CivicSense home">
            <Logo />
          </Link>
          {isCitizen && (
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              <CitizenNav />
            </nav>
          )}
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            {isCitizen && <NotificationBell />}
            {user ? (
              <button
                type="button"
                onClick={logout}
                className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-ink-soft hover:bg-black/[0.04] md:flex"
              >
                <LogOut className="size-4" aria-hidden />
                {t('nav.logout')}
              </button>
            ) : (
              location.pathname !== '/login' && (
                <ButtonLink to="/login" variant="secondary" size="sm" className="hidden sm:inline-flex">
                  {t('nav.login')}
                </ButtonLink>
              )
            )}
            <button
              type="button"
              className="flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-black/[0.04] md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-label={t('nav.menu')}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-line px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {isCitizen && <CitizenNav onNavigate={() => setMenuOpen(false)} />}
              {!user && (
                <>
                  <NavLink to="/login" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    {t('nav.login')}
                  </NavLink>
                  <NavLink to="/register" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                    {t('nav.register')}
                  </NavLink>
                </>
              )}
              {user && (
                <button type="button" onClick={logout} className="rounded-lg px-3 py-2 text-left text-sm text-ink-soft">
                  {t('nav.logout')}
                </button>
              )}
            </nav>
            <div className="mt-3 border-t border-line pt-3">
              <LanguageSwitcher />
            </div>
          </div>
        )}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="no-print border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted sm:px-6">
          <span>CivicSense · {t('brand.tagline')}</span>
          <span>{t('landing.demoNote')}</span>
        </div>
      </footer>
    </div>
  );
}

export function PageContainer({ children, narrow = false }) {
  return <div className={`mx-auto px-4 py-8 sm:px-6 sm:py-10 ${narrow ? 'max-w-3xl' : 'max-w-6xl'}`}>{children}</div>;
}
