import { useEffect, useRef } from 'react';
import { ArrowLeft, Bell, CalendarDays, Compass, Home, LayoutDashboard, Monitor, Moon, Sun, User, Users, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from './store';
import { AppLogo } from '../components/EntityLogo';
import { Button } from '../components/ui/Primitives';
import { useToastMotion } from '../lib/animations';
import { resolveActivePageWorld } from '../lib/pageTheme';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}

export function Layout() {
  const {
    isManager,
    unreadCount,
    themeMode,
    darkMode,
    cycleThemeMode,
    toast,
    clearToast,
    notificationPromptOpen,
    dismissNotificationPrompt,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const toastRef = useRef<HTMLDivElement | null>(null);
  const toastVisible = Boolean(toast && !notificationPromptOpen);
  const activeWorld = resolveActivePageWorld(location.pathname);
  const isHome = location.pathname === '/';
  useToastMotion(toastRef, toastVisible);

  // Scroll to top smoothly when navigating between routes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  // Listen for native Android back button fallback when SPA history is empty
  useEffect(() => {
    const onGoHome = () => navigate('/', { replace: true });
    window.addEventListener('juet-go-home', onGoHome);
    return () => window.removeEventListener('juet-go-home', onGoHome);
  }, [navigate]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  // Keep mobile status bar / browser theme-color synced with the active themed world
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    meta.setAttribute('content', activeWorld ? activeWorld.pageBg : darkMode ? '#141311' : '#1b4d3e');
  }, [activeWorld, darkMode]);

  const navItems: NavItem[] = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/events', label: 'Events', icon: CalendarDays },
    { to: '/clubs', label: 'Clubs', icon: Users },
    { to: '/me', label: 'Me', icon: User },
  ];

  if (isManager) {
    navItems.push({ to: '/manage', label: 'Manage', icon: LayoutDashboard });
  }

  const hideBottomBar = location.pathname === '/onboarding';

  return (
    <div
      className={`min-h-screen overflow-x-hidden transition-colors duration-300 ${
        activeWorld
          ? activeWorld.pageClass
          : 'bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100'
      }`}
      style={activeWorld ? { color: activeWorld.textPrimary } : undefined}
    >
      {/* Minimal mobile-first top bar (safe-top keeps it cleanly below Android status bar + built-in Back button on every sub-page) */}
      <header
        className={`safe-top sticky top-0 z-30 border-b backdrop-blur transition-colors duration-300 ${
          activeWorld ? '' : 'border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-900/95'
        }`}
        style={
          activeWorld
            ? { backgroundColor: activeWorld.chromeBg, borderColor: activeWorld.chromeBorder }
            : undefined
        }
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            {!isHome ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className={`-ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  activeWorld
                    ? 'hover:bg-white/10'
                    : 'text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
                }`}
                style={activeWorld ? { color: activeWorld.accent } : undefined}
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
            <Link to="/" className="flex min-h-10 min-w-0 items-center gap-2">
              <AppLogo size={32} />
              <span className="min-w-0 leading-tight">
                <span className="font-editorial block truncate text-base font-bold leading-none tracking-tight sm:text-lg">
                  JUET Connect
                </span>
                <span
                  className={`font-ui mt-0.5 block truncate text-[10px] font-medium uppercase tracking-wider ${
                    activeWorld ? '' : 'text-slate-500 dark:text-slate-400'
                  }`}
                  style={activeWorld ? { color: activeWorld.textMuted } : undefined}
                >
                  Unofficial • Student-built
                </span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={cycleThemeMode}
              aria-label={`Theme: ${themeMode === 'system' ? 'System' : themeMode === 'dark' ? 'Dark' : 'Light'} (tap to switch)`}
              title={`Theme: ${themeMode === 'system' ? 'Follow phone' : themeMode}`}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                activeWorld
                  ? 'hover:bg-white/10'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              style={activeWorld ? { color: activeWorld.accent } : undefined}
            >
              {themeMode === 'system' ? (
                <Monitor className="h-5 w-5" />
              ) : darkMode ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            <Link
              to="/notifications"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                activeWorld
                  ? 'hover:bg-white/10'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              style={activeWorld ? { color: activeWorld.textPrimary } : undefined}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-700 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      {/* Main content (compact mobile-first spacing across all pages) */}
      <main className="mx-auto w-full max-w-3xl px-3 pb-6 pt-3.5 sm:px-4">
        <Outlet />
      </main>

      {/* Footer (clearly visible above bottom navbar when scrolled to bottom) */}
      <footer
        className={`mx-auto max-w-3xl border-t px-3 pt-4 text-xs sm:px-4 ${hideBottomBar ? 'pb-8' : 'pb-24'} ${
          activeWorld ? '' : 'border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400'
        }`}
        style={
          activeWorld
            ? { borderColor: activeWorld.chromeBorder, color: activeWorld.textMuted }
            : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>JUET Connect — unofficial, student-built campus app.</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/archive" className="underline-offset-2 hover:underline">
              Archive
            </Link>
            <Link to="/privacy" className="underline-offset-2 hover:underline">
              Privacy
            </Link>
            <Link to="/terms" className="underline-offset-2 hover:underline">
              Terms
            </Link>
            <Link to="/delete-account" className="underline-offset-2 hover:underline">
              Delete account
            </Link>
          </div>
        </div>
      </footer>

      {/* Unified bottom navigation bar (transforms smoothly inside themed worlds) */}
      {!hideBottomBar ? (
        <nav
          aria-label="Main navigation"
          className={`safe-bottom fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur transition-colors duration-300 ${
            activeWorld ? '' : 'border-slate-200 bg-white/98 dark:border-slate-800 dark:bg-slate-900/98'
          }`}
          style={
            activeWorld
              ? { backgroundColor: activeWorld.chromeBg, borderColor: activeWorld.chromeBorder }
              : undefined
          }
        >
          <div
            className={`mx-auto grid max-w-3xl ${
              navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `font-ui relative flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold tracking-tight transition-colors active:scale-95 sm:text-xs ${
                      activeWorld
                        ? ''
                        : isActive
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`
                  }
                  style={({ isActive }) =>
                    activeWorld
                      ? { color: isActive ? activeWorld.accent : activeWorld.textMuted }
                      : undefined
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        <span
                          aria-hidden="true"
                          className={`absolute top-0 h-0.5 w-10 rounded-full ${
                            activeWorld ? '' : 'bg-blue-700 dark:bg-blue-400'
                          }`}
                          style={activeWorld ? { backgroundColor: activeWorld.accent } : undefined}
                        />
                      ) : null}
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      ) : null}

      {/* Notification permission prompt (shown after first join/registration) */}
      {notificationPromptOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notif-prompt-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="notif-prompt-title" className="text-lg font-bold text-slate-900 dark:text-slate-50">
              Get updates for what you joined?
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              We only send alerts for your clubs, event changes, payment updates, and a reminder one day before.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Button onClick={() => dismissNotificationPrompt(true)}>Turn on alerts</Button>
              <Button variant="secondary" onClick={() => dismissNotificationPrompt(false)}>
                Not now
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Toast (hidden while modal is open so it never overlaps buttons) */}
      {toastVisible ? (
        <div className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center">
          <div
            ref={toastRef}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl dark:bg-slate-100 dark:text-slate-900"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Close message"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-white/15 dark:hover:bg-slate-900/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
