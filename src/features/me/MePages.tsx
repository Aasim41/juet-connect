import { useState } from 'react';
import {
  Bell,
  ChevronRight,
  LogIn,
  LogOut,
  Moon,
  Shield,
  Sun,
  Ticket,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/store';
import { ClubLogo } from '../../components/EntityLogo';
import { Badge, Button, Card, ListStateGuard, PageHeader, StatusBadge } from '../../components/ui/Primitives';
import { formatIstDateTime, formatPaise, formatRelativeTime } from '../../lib/dates';
import type { ListViewState, UserRole } from '../../lib/types';

export function MePage() {
  const navigate = useNavigate();
  const {
    role,
    setRole,
    currentUser,
    clubs,
    memberships,
    registrations,
    unreadCount,
    darkMode,
    toggleDarkMode,
    listViewState,
    setListViewState,
    updateProfile,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [branch, setBranch] = useState(currentUser?.branch ?? '');
  const [year, setYear] = useState(currentUser?.year ?? 1);

  const myClubs = currentUser
    ? memberships
        .filter((m) => m.userId === currentUser.id)
        .map((m) => ({
          membership: m,
          club: clubs.find((c) => c.id === m.clubId),
        }))
        .filter((entry): entry is { membership: typeof entry.membership; club: NonNullable<typeof entry.club> } =>
          Boolean(entry.club),
        )
    : [];

  const myActiveRegCount = currentUser
    ? registrations.filter((r) => r.userId === currentUser.id && r.status !== 'cancelled').length
    : 0;

  const roles: Array<{ id: UserRole; label: string }> = [
    { id: 'visitor', label: 'Visitor' },
    { id: 'student', label: 'Student' },
    { id: 'coordinator', label: 'Coordinator' },
    { id: 'organiser', label: 'Organiser' },
    { id: 'admin', label: 'Admin' },
  ];

  const states: Array<{ id: ListViewState; label: string }> = [
    { id: 'ready', label: 'Normal' },
    { id: 'loading', label: 'Loading' },
    { id: 'empty', label: 'Empty' },
    { id: 'error', label: 'Error' },
  ];

  return (
    <div className="space-y-3.5">
      <PageHeader title="Me" subtitle={currentUser ? 'Your profile, clubs and registrations.' : 'Sign in to join clubs and register.'} />

      {!currentUser ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">You are browsing as a visitor</h2>
          <p className="text-base text-slate-600 dark:text-slate-400">
            Sign in with Google to join clubs, register for events and get notifications.
          </p>
          <Button onClick={() => navigate('/onboarding?next=/me')} className="w-full sm:w-auto">
            <LogIn className="h-5 w-5" aria-hidden="true" />
            Sign in with Google
          </Button>
        </Card>
      ) : (
        <>
          {/* Profile card */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{currentUser.fullName}</h2>
                <p className="text-base text-slate-600 dark:text-slate-400">{currentUser.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {currentUser.enrolmentNo ? <Badge tone="blue">{currentUser.enrolmentNo}</Badge> : null}
                  {currentUser.branch ? <Badge tone="neutral">{currentUser.branch}</Badge> : null}
                  {currentUser.year ? <Badge tone="neutral">Year {currentUser.year}</Badge> : null}
                  {role !== 'student' ? <Badge tone="slate" >{role}</Badge> : null}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFullName(currentUser.fullName);
                    setPhone(currentUser.phone ?? '');
                    setBranch(currentUser.branch ?? '');
                    setYear(currentUser.year ?? 1);
                    setEditing((prev) => !prev);
                  }}
                >
                  {editing ? 'Cancel' : 'Edit profile'}
                </Button>
                <Link
                  to="/onboarding?next=/me"
                  className="font-ui inline-flex min-h-10 items-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Onboarding
                </Link>
              </div>
            </div>

            {editing ? (
              <form
                className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateProfile({
                    fullName,
                    enrolmentNo: currentUser.enrolmentNo ?? '',
                    branch,
                    year,
                    phone,
                  });
                  setEditing(false);
                }}
              >
                <label className="block space-y-1">
                  <span className="text-base font-semibold">Full name</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-base font-semibold">Branch</span>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-base font-semibold">Year</span>
                    <select
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                    >
                      {[1, 2, 3, 4, 5].map((y) => (
                        <option key={y} value={y}>
                          Year {y}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-base font-semibold">Phone (optional)</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
                <Button type="submit" className="w-full">
                  Save profile
                </Button>
              </form>
            ) : null}
          </Card>

          {/* Quick links */}
          <Card className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            <Link
              to="/me/registrations"
              className="flex min-h-12 items-center justify-between px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <span className="flex items-center gap-2.5 font-semibold">
                <Ticket className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                My registrations
              </span>
              <span className="flex items-center gap-1.5 text-slate-500">
                <Badge tone="neutral">{myActiveRegCount}</Badge>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            <Link
              to="/notifications"
              className="flex min-h-12 items-center justify-between px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <span className="flex items-center gap-2.5 font-semibold">
                <Bell className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                Notifications
              </span>
              <span className="flex items-center gap-1.5 text-slate-500">
                {unreadCount > 0 ? <Badge tone="red">{unreadCount} new</Badge> : null}
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            {role === 'admin' ? (
              <Link
                to="/admin"
                className="flex min-h-12 items-center justify-between px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-2.5 font-semibold">
                  <Shield className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                  Admin panel
                </span>
                <ChevronRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="flex min-h-12 w-full items-center justify-between px-3.5 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <span className="flex items-center gap-2.5 font-semibold">
                {darkMode ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-slate-600" />}
                Appearance
              </span>
              <span className="text-xs font-medium text-slate-500">{darkMode ? 'Dark' : 'Light'}</span>
            </button>
          </Card>

          {/* My clubs */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold">My clubs</h2>
            {myClubs.length > 0 ? (
              <div className="space-y-2">
                {myClubs.map(({ club, membership }) => (
                  <Link key={club.id} to={`/clubs/${club.slug}`} className="block">
                    <Card className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <ClubLogo
                          slug={club.slug}
                          name={club.name}
                          logoText={club.logoText}
                          logoColor={club.logoColor}
                          logoUrl={club.logoUrl}
                          size={44}
                        />
                        <div>
                          <p className="font-bold">{club.name}</p>
                          <p className="text-sm text-slate-500">
                            {membership.status === 'pending'
                              ? 'Request pending'
                              : membership.muted
                                ? 'Alerts muted'
                                : 'Member'}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400" aria-hidden="true" />
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <Card className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Users className="h-5 w-5" aria-hidden="true" />
                  Not in any club yet.
                </span>
                <Link to="/clubs" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                  Browse
                </Link>
              </Card>
            )}
          </section>

          {/* Account actions */}
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setRole('visitor')}>
              <LogOut className="h-5 w-5" aria-hidden="true" />
              Sign out
            </Button>
            <Link
              to="/delete-account"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-rose-300 px-4 font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-5 w-5" aria-hidden="true" />
              Delete account
            </Link>
          </div>
        </>
      )}

      {/* Phase 1 preview controls (removed in Phase 2 auth wiring) */}
      <Card className="space-y-3 border-dashed border-blue-300 bg-blue-50/40 dark:border-blue-900 dark:bg-blue-950/20">
        <div className="flex items-center gap-2 text-sm font-bold text-blue-900 dark:text-blue-200">
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          Phase 1 preview controls (fake data)
        </div>
        <div>
          <p className="mb-1.5 text-sm text-slate-600 dark:text-slate-400">Preview as role</p>
          <div className="flex flex-wrap gap-1.5">
            {roles.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`min-h-8 rounded-full px-2.5 text-xs font-semibold ${
                  role === item.id
                    ? 'bg-blue-700 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-sm text-slate-600 dark:text-slate-400">Preview list state (Home / Events / Clubs)</p>
          <div className="flex flex-wrap gap-1.5">
            {states.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setListViewState(item.id)}
                className={`min-h-8 rounded-full px-2.5 text-xs font-semibold ${
                  listViewState === item.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

export function MyRegistrationsPage() {
  const { currentUser, registrations, events, listViewState, setListViewState } = useApp();

  const myRegs = currentUser
    ? registrations.filter((r) => r.userId === currentUser.id)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader title="My registrations" subtitle="Track seats, teams and payment approvals." />

      <ListStateGuard
        state={listViewState}
        isEmpty={myRegs.length === 0}
        emptyTitle="No registrations yet"
        emptyBody="Pick an upcoming event or workshop to reserve your seat."
        onRetry={() => setListViewState('ready')}
        emptyAction={
          <Link
            to="/events"
            className="inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white"
          >
            Browse events
          </Link>
        }
      >
        <div className="space-y-3">
          {myRegs.map((reg) => {
            const event = events.find((e) => e.id === reg.eventId);
            if (!event) return null;
            return (
              <Link key={reg.id} to={`/events/${event.id}`} className="block">
                <Card className="hover:border-blue-300 dark:hover:border-blue-800">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-500">{event.hostName}</p>
                      <h2 className="text-lg font-bold">{event.title}</h2>
                    </div>
                    <StatusBadge status={reg.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    {formatIstDateTime(event.startsAt)} • {formatPaise(event.feePaise)}
                    {reg.utr ? ` • UTR ${reg.utr}` : ''}
                  </p>
                  {reg.rejectReason ? (
                    <p className="mt-2 text-sm font-medium text-rose-700 dark:text-rose-400">
                      {reg.rejectReason}
                    </p>
                  ) : null}
                </Card>
              </Link>
            );
          })}
        </div>
      </ListStateGuard>
    </div>
  );
}

export function NotificationsPage() {
  const { currentUser, notifications, markNotificationRead, markAllNotificationsRead, unreadCount } = useApp();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle="Your inbox works even when push alerts are off."
        action={
          unreadCount > 0 ? (
            <Button variant="secondary" onClick={markAllNotificationsRead}>
              Mark all read
            </Button>
          ) : null
        }
      />

      {!currentUser ? (
        <Card className="space-y-3">
          <p className="text-base text-slate-600 dark:text-slate-400">
            Sign in to view your notifications.
          </p>
          <Link
            to="/onboarding?next=/notifications"
            className="inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white"
          >
            Sign in
          </Link>
        </Card>
      ) : notifications.length === 0 ? (
        <Card>
          <p className="text-base text-slate-600 dark:text-slate-400">No notifications yet.</p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => (
            <Link
              key={item.id}
              to={item.url}
              onClick={() => markNotificationRead(item.id)}
              className="block"
            >
              <Card
                className={
                  item.readAt
                    ? ''
                    : 'border-blue-300 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/30'
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold">{item.title}</h2>
                  {!item.readAt ? <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-700" /> : null}
                </div>
                <p className="mt-1 text-base text-slate-600 dark:text-slate-300">{item.body}</p>
                <p className="mt-2 text-sm text-slate-500">{formatRelativeTime(item.createdAt)}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
