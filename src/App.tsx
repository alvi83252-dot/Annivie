import { useEffect } from 'react';
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Download, Tv, X } from 'lucide-react';
import { TvHomePage } from './pages/tv/TvHome';
import { TvDownloadsPage } from './pages/tv/TvDownloads';
import { TvWatchPage } from './pages/tv/TvWatch';
import { useToast } from './store/toast';
import { useInstall } from './store/install';

function navClass(isActive: boolean): string {
  return [
    'inline-flex shrink-0 items-center gap-2 rounded-full px-2.5 py-2 text-xs font-medium transition sm:px-3.5 sm:text-sm',
    isActive
      ? 'bg-emerald-400/15 text-emerald-100 ring-1 ring-emerald-300/30'
      : 'text-fog hover:bg-raised/70 hover:text-chalk',
  ].join(' ');
}

function Header() {
  const canInstall = useInstall((state) => state.canInstall);
  const standalone = useInstall((state) => state.standalone);
  const install = useInstall((state) => state.install);

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
        <Link to="/tv" className="flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Annivie home">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            width={40}
            height={40}
            className="h-9 w-9 shrink-0 rounded-2xl shadow-lg shadow-emerald-950/40 sm:h-10 sm:w-10"
          />
          <span className="min-w-0">
            <span className="block font-display text-base font-bold leading-none tracking-tight sm:text-lg">
              annivie
            </span>
            <span className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-200/70 min-[420px]:block">
              Greendale TV
            </span>
          </span>
        </Link>
        <nav className="flex shrink-0 items-center gap-1 sm:gap-1.5" aria-label="Main navigation">
          <NavLink to="/tv" end aria-label="Browse" className={({ isActive }) => navClass(isActive)}>
            <Tv className="h-4 w-4 shrink-0" />
            <span className="hidden min-[420px]:inline">Browse</span>
          </NavLink>
          <NavLink to="/tv/downloads" aria-label="Downloads" className={({ isActive }) => navClass(isActive)}>
            <Download className="h-4 w-4 shrink-0" />
            <span className="hidden min-[420px]:inline">Downloads</span>
          </NavLink>
          {canInstall && !standalone ? (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 px-3 py-2 text-xs font-semibold text-ink transition hover:brightness-110 sm:gap-2 sm:px-3.5 sm:text-sm"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Install app</span>
              <span className="sm:hidden">Install</span>
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

function Toast() {
  const message = useToast((state) => state.message);
  const dismiss = useToast((state) => state.dismiss);
  if (!message) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[140] flex justify-center px-4">
      <div className="pointer-events-auto flex animate-rise items-center gap-3 rounded-full border border-emerald-300/25 bg-surface/95 px-4 py-2.5 text-sm shadow-2xl backdrop-blur">
        <Tv className="h-4 w-4 shrink-0 text-emerald-300" />
        <span className="max-w-[70vw] truncate">{message}</span>
        <button type="button" onClick={dismiss} aria-label="Dismiss message" className="text-fog hover:text-chalk">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function AppShell() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto w-full max-w-[1440px] px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-8">
        <div key={location.pathname} className="animate-fade">
          <Outlet />
        </div>
      </main>
      <footer className="mx-auto w-full max-w-[1440px] px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] text-center text-[11px] leading-relaxed text-fog/70 sm:px-6 lg:px-8">
        Annivie plays its four included Community episodes and MP4 files you import from your own device. It does not use streaming services.
      </footer>
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/tv" replace />} />
        <Route path="tv" element={<TvHomePage />} />
        <Route path="tv/downloads" element={<TvDownloadsPage />} />
        <Route path="tv/watch/:seriesId/:episodeId" element={<TvWatchPage />} />
        <Route path="*" element={<Navigate to="/tv" replace />} />
      </Route>
    </Routes>
  );
}
