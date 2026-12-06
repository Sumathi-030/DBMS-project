import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { USE_MOCK } from '../lib/config';
import { resetMockData } from '../api/mock/db';
import { tokenStore } from '../api/client';
import Container from './Container';
import Navbar from './Navbar';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function resetDemo() {
  if (!window.confirm('Reset the demo data? Your projects and saved tutorials in this browser will be deleted.')) return;
  resetMockData();
  tokenStore.clear();
  window.location.assign('/');
}

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="mt-10 border-t border-ink/10 bg-surface py-4 text-sm text-ink/80">
        <Container className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-bold text-ink">StitchCraft AI</p>
          {USE_MOCK && (
            <div className="flex flex-wrap items-center gap-3">
              <p>Demo mode: everything is saved in this browser only.</p>
              <button
                type="button"
                onClick={resetDemo}
                className="rounded-full bg-lilac-100 px-3.5 py-1.5 text-xs font-bold text-ink hover:bg-lilac-200"
              >
                Reset demo data
              </button>
            </div>
          )}
        </Container>
      </footer>
    </div>
  );
}
