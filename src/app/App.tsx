import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './Layout';
import { AppProvider } from './store';
import { useApp } from './useApp';
import { HomePage } from '../features/home/HomePage';

// Code-split secondary routes so initial mobile/APK load stays blazing fast
const EventsPage = lazy(() =>
  import('../features/events/EventsPage').then((m) => ({ default: m.EventsPage })),
);
const EventDetailPage = lazy(() =>
  import('../features/events/EventDetailPage').then((m) => ({ default: m.EventDetailPage })),
);
const FestEditionPage = lazy(() =>
  import('../features/fests/FestsPages').then((m) => ({ default: m.FestEditionPage })),
);
const ArchivePage = lazy(() =>
  import('../features/fests/FestsPages').then((m) => ({ default: m.ArchivePage })),
);
const ClubsPage = lazy(() =>
  import('../features/clubs/ClubsPages').then((m) => ({ default: m.ClubsPage })),
);
const ClubDetailPage = lazy(() =>
  import('../features/clubs/ClubsPages').then((m) => ({ default: m.ClubDetailPage })),
);
const MePage = lazy(() => import('../features/me/MePages').then((m) => ({ default: m.MePage })));
const MyRegistrationsPage = lazy(() =>
  import('../features/me/MePages').then((m) => ({ default: m.MyRegistrationsPage })),
);
const SavedItemsPage = lazy(() =>
  import('../features/me/MePages').then((m) => ({ default: m.SavedItemsPage })),
);
const NotificationsPage = lazy(() =>
  import('../features/me/MePages').then((m) => ({ default: m.NotificationsPage })),
);
const OnboardingPage = lazy(() =>
  import('../features/auth/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const ManageHubPage = lazy(() =>
  import('../features/manage/ManagePages').then((m) => ({ default: m.ManageHubPage })),
);
const ManageClubPage = lazy(() =>
  import('../features/manage/ManagePages').then((m) => ({ default: m.ManageClubPage })),
);
const ManageEditionPage = lazy(() =>
  import('../features/manage/ManagePages').then((m) => ({ default: m.ManageEditionPage })),
);
const AdminPage = lazy(() =>
  import('../features/admin/AdminPage').then((m) => ({ default: m.AdminPage })),
);
const PrivacyPage = lazy(() =>
  import('../features/legal/LegalPages').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() =>
  import('../features/legal/LegalPages').then((m) => ({ default: m.TermsPage })),
);
const DeleteAccountPage = lazy(() =>
  import('../features/legal/LegalPages').then((m) => ({ default: m.DeleteAccountPage })),
);

function RouteSkeleton() {
  return (
    <div className="space-y-3 py-1" aria-busy="true" aria-label="Loading page">
      <div className="skeleton-shimmer h-7 w-40 rounded-lg" />
      <div className="skeleton-shimmer h-4 w-64 rounded-md" />
      <div className="skeleton-shimmer h-36 w-full rounded-2xl" />
      <div className="skeleton-shimmer h-24 w-full rounded-xl" />
    </div>
  );
}

const queryClient = new QueryClient();

const ONBOARDING_EXEMPT_PATHS = new Set(['/onboarding', '/privacy', '/terms', '/delete-account']);

function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  const location = useLocation();
  if ((!currentUser || !currentUser.onboarded) && !ONBOARDING_EXEMPT_PATHS.has(location.pathname)) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={location.pathname === '/' ? '/onboarding' : `/onboarding?next=${next}`} replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteSkeleton />}>
            <OnboardingGate>
              <Routes>
                <Route element={<Layout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/events" element={<EventsPage />} />
                  <Route path="/events/:id" element={<EventDetailPage />} />
                  <Route path="/fests" element={<Navigate to="/events" replace />} />
                  <Route path="/fests/:slug/:year" element={<FestEditionPage />} />
                  <Route path="/archive" element={<ArchivePage />} />
                  <Route path="/clubs" element={<ClubsPage />} />
                  <Route path="/clubs/:slug" element={<ClubDetailPage />} />
                  <Route path="/me" element={<MePage />} />
                  <Route path="/me/registrations" element={<MyRegistrationsPage />} />
          <Route path="/me/saved" element={<SavedItemsPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/manage" element={<ManageHubPage />} />
                  <Route path="/manage/clubs/:id" element={<ManageClubPage />} />
                  <Route path="/manage/editions/:id" element={<ManageEditionPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/delete-account" element={<DeleteAccountPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </OnboardingGate>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
}
