import { useState } from 'react';
import {
  Bell,
  BellOff,
  Bookmark,
  ChevronRight,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Shield,
  Sun,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ClubLogo } from '../../components/EntityLogo';
import { Badge, Button, Card, ListStateGuard, PageHeader, StatusBadge } from '../../components/ui/Primitives';
import { backendApi } from '../../lib/api';
import { formatIstDateTime, formatIstTimestamp, formatPaise } from '../../lib/dates';
import {
  getLastPushError,
  registerNativePush,
  requestNotificationPermission,
  showLocalNotification,
} from '../../lib/push';
import type { ClubAlertLevel } from '../../lib/types';

export function MePage() {
  const navigate = useNavigate();
  const {
    role,
    signOut,
    currentUser,
    clubs,
    editions,
    memberships,
    registrations,
    bookmarks,
    roleRequests,
    submitRoleRequest,
    unreadCount,
    themeMode,
    setThemeMode,
    updateProfile,
    setClubAlertLevel,
    quietHours,
    isQuietNow,
    updateQuietHours,
    showToast,
  } = useApp();
  const [testingPush, setTestingPush] = useState(false);

  const [editing, setEditing] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [roleFormOpen, setRoleFormOpen] = useState(false);
  const [reqRole, setReqRole] = useState<'coordinator' | 'organiser'>('coordinator');
  const [reqTargetId, setReqTargetId] = useState('');
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [branch, setBranch] = useState(currentUser?.branch ?? '');
  const [year, setYear] = useState(currentUser?.year ?? 1);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const myRoleRequests = currentUser
    ? roleRequests.filter((r) => r.userId === currentUser.id)
    : [];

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

  const themeOptions: Array<{ id: 'system' | 'light' | 'dark'; label: string; icon: typeof Monitor }> = [
    { id: 'system', label: 'System', icon: Monitor },
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
  ];

  return (
    <div className="space-y-3.5">
      <PageHeader title="Me" subtitle={currentUser ? 'Your profile, clubs and registrations.' : 'Complete setup to join clubs and register.'} />

      {!currentUser ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">Not signed in</h2>
          <p className="text-base text-slate-600 dark:text-slate-400">
            Complete onboarding to join clubs, register for events and get notifications.
          </p>
          <Button onClick={() => navigate('/onboarding?next=/me')} className="w-full sm:w-auto">
            <LogIn className="h-5 w-5" aria-hidden="true" />
            Set up profile
          </Button>
        </Card>
      ) : (
        <>
          {/* Rich editorial profile banner */}
          <Card className="overflow-hidden p-0">
            <div className="profile-hero-banner p-4 text-white sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 font-editorial text-xl font-bold text-[#fae4b3] backdrop-blur"
                    aria-hidden="true"
                  >
                    {currentUser.fullName
                      .trim()
                      .split(/\s+/)
                      .map((p) => p[0]?.toUpperCase() ?? '')
                      .join('')
                      .slice(0, 2) || 'JC'}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-editorial truncate text-xl font-bold text-white">{currentUser.fullName}</h2>
                    <p className="truncate text-xs text-stone-200">{currentUser.email}</p>
                    {currentUser.phone ? (
                      <p className="mt-0.5 text-xs text-[#f5d590]">+91 {currentUser.phone}</p>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFullName(currentUser.fullName);
                    setPhone(currentUser.phone ?? '');
                    setBranch(currentUser.branch ?? '');
                    setYear(currentUser.year ?? 1);
                    setPhoneError(null);
                    setEditing((prev) => !prev);
                  }}
                  className="glass-chip font-ui inline-flex min-h-9 items-center rounded-full px-3 text-xs font-semibold text-white hover:bg-white/20"
                >
                  {editing ? 'Cancel' : 'Edit profile'}
                </button>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {currentUser.enrolmentNo ? (
                  <span className="font-mono-tech rounded-full bg-[#f5d590] px-2.5 py-0.5 text-[11px] font-bold text-[#2b1b05]">
                    {currentUser.enrolmentNo}
                  </span>
                ) : null}
                {currentUser.branch ? (
                  <span className="glass-chip rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {currentUser.branch}
                  </span>
                ) : null}
                {currentUser.year ? (
                  <span className="glass-chip rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Year {currentUser.year}
                  </span>
                ) : null}
                {role !== 'student' ? (
                  <span className="rounded-full bg-[#b84a27] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white">
                    {role}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-slate-200/80 dark:divide-slate-800/80">
              <div className="p-3 text-center">
                <p className="font-editorial text-lg font-bold text-[#215e5d] dark:text-[#7bc0bd]">{myClubs.length}</p>
                <p className="type-caption text-slate-500 dark:text-slate-400">Clubs</p>
              </div>
              <div className="p-3 text-center">
                <p className="font-editorial text-lg font-bold text-[#b84a27] dark:text-[#e89575]">{myActiveRegCount}</p>
                <p className="type-caption text-slate-500 dark:text-slate-400">Events</p>
              </div>
              <div className="p-3 text-center">
                <p className="font-editorial text-lg font-bold text-[#7a2238] dark:text-[#db8098]">{unreadCount}</p>
                <p className="type-caption text-slate-500 dark:text-slate-400">Unread</p>
              </div>
            </div>

            {editing ? (
              <form
                className="space-y-3 border-t border-slate-200 p-4 dark:border-slate-800"
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleanPhone = phone.replace(/\D/g, '');
                  if (cleanPhone.length !== 10) {
                    setPhoneError('Enter a valid 10-digit phone number.');
                    return;
                  }
                  setPhoneError(null);
                  updateProfile({
                    fullName,
                    enrolmentNo: currentUser.enrolmentNo ?? '',
                    branch,
                    year,
                    phone: cleanPhone,
                  });
                  setEditing(false);
                }}
              >
                <label className="block space-y-1">
                  <span className="text-base font-semibold">Full name *</span>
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
                  <span className="text-base font-semibold">Phone number *</span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    minLength={10}
                    maxLength={10}
                    pattern="\d{10}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
                  />
                  {phoneError ? (
                    <span className="block text-xs font-semibold text-rose-700 dark:text-rose-400">
                      {phoneError}
                    </span>
                  ) : null}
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
              to="/me/saved"
              className="flex min-h-12 items-center justify-between px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
            >
              <span className="flex items-center gap-2.5 font-semibold">
                <Bookmark className="h-4 w-4 text-[#b07414] dark:text-[#e2b04b]" aria-hidden="true" />
                Saved notices &amp; events
              </span>
              <span className="flex items-center gap-1.5 text-slate-500">
                <Badge tone="neutral">{bookmarks.length}</Badge>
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
            <div className="space-y-2 px-3.5 py-3">
              <p className="text-sm font-semibold">Appearance</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100/90 p-1 dark:bg-slate-800/80">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = themeMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setThemeMode(opt.id)}
                      className={`font-ui inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-all ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Role verification status & request */}
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">Role</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Current: <span className="capitalize font-semibold">{role}</span>
                </p>
              </div>
              <Button variant="secondary" onClick={() => setRoleFormOpen((prev) => !prev)} className="min-h-10 text-xs">
                {roleFormOpen ? 'Close' : 'Request role'}
              </Button>
            </div>

            {myRoleRequests.length > 0 ? (
              <div className="space-y-1.5 border-t border-slate-200/80 pt-2.5 dark:border-slate-800/80">
                {myRoleRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="capitalize text-slate-700 dark:text-slate-300">
                      {req.requestedRole} — <strong>{req.targetName}</strong>
                    </span>
                    <Badge
                      tone={
                        req.status === 'approved'
                          ? 'green'
                          : req.status === 'declined'
                            ? 'red'
                            : 'ochre'
                      }
                    >
                      {req.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : null}

            {roleFormOpen ? (
              <form
                className="space-y-2.5 border-t border-slate-200/80 pt-3 dark:border-slate-800/80"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!reqTargetId) return;
                  submitRoleRequest(reqRole, [reqTargetId]);
                  setReqTargetId('');
                  setRoleFormOpen(false);
                }}
              >
                <select
                  value={reqRole}
                  onChange={(e) => {
                    setReqRole(e.target.value as 'coordinator' | 'organiser');
                    setReqTargetId('');
                  }}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="coordinator">Coordinator (club / wing)</option>
                  <option value="organiser">Organiser (fest edition)</option>
                </select>
                <select
                  required
                  value={reqTargetId}
                  onChange={(e) => setReqTargetId(e.target.value)}
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">
                    {reqRole === 'coordinator' ? 'Select club or wing' : 'Select fest edition'}
                  </option>
                  {reqRole === 'coordinator'
                    ? clubs
                        .filter((c) => c.isActive)
                        .map((club) => (
                          <option key={club.id} value={club.id}>
                            {club.name}
                          </option>
                        ))
                    : editions
                        .filter((ed) => ed.status === 'published')
                        .map((ed) => (
                          <option key={ed.id} value={ed.id}>
                            {ed.festName} {ed.year}
                          </option>
                        ))}
                </select>
                <Button type="submit" className="min-h-10 w-full text-xs">
                  Submit for admin approval
                </Button>
              </form>
            ) : null}
          </Card>

          {/* Alerts & Quiet Hours */}
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 font-bold">
                  {quietHours.enabled ? (
                    <BellOff className="h-4 w-4 text-[#643159] dark:text-[#d99ac9]" aria-hidden="true" />
                  ) : (
                    <Bell className="h-4 w-4 text-[#1b4d3e] dark:text-[#78be9f]" aria-hidden="true" />
                  )}
                  Alerts &amp; Quiet hours
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Silence pushes during exams or sleep (IST).
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={quietHours.enabled}
                  onChange={(e) => updateQuietHours({ ...quietHours, enabled: e.target.checked })}
                  className="h-4 w-4"
                />
                {quietHours.enabled ? 'On' : 'Off'}
              </label>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800/80">
              <Button
                variant="secondary"
                className="min-h-9 px-3 text-xs"
                onClick={() => {
                  void requestNotificationPermission().then(async (perm) => {
                    if (perm === 'granted') {
                      const ok = await registerNativePush({ promptIfNeeded: true });
                      showToast(
                        ok
                          ? 'Device registered for locked-screen push alerts.'
                          : 'Permission enabled — alerts appear in your inbox.',
                      );
                    } else if (perm === 'denied') {
                      showToast('Blocked in phone settings — enable Notifications for JUET Connect.');
                    } else {
                      showToast('Browser alerts are optional; Android APK delivers full push.');
                    }
                  });
                }}
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                Enable on this device
              </Button>
              {backendApi.isReady ? (
                <Button
                  variant="ghost"
                  disabled={testingPush}
                  className="min-h-9 px-3 text-xs"
                  onClick={() => {
                    setTestingPush(true);
                    void (async () => {
                      const localShown = await showLocalNotification({
                        title: 'JUET Connect test alert',
                        body: 'Local Android notification shade banner is working.',
                        url: '/me',
                      });
                      const { data, error } = await backendApi.sendTestPushSelf();
                      if (error) {
                        showToast(error.message);
                      } else {
                        const count = (data as { device_tokens_count?: number } | null)?.device_tokens_count ?? 0;
                        showToast(
                          localShown
                            ? `Notification banner shown & FCM test sent (${count} device${count === 1 ? '' : 's'}).`
                            : count > 0
                              ? `FCM test sent to ${count} registered device${count === 1 ? '' : 's'}.`
                              : 'Inbox alert queued (0 phones registered yet).',
                        );
                      }
                    })().finally(() => setTestingPush(false));
                  }}
                >
                  {testingPush ? 'Sending…' : 'Send test alert'}
                </Button>
              ) : null}
            </div>
            {getLastPushError() ? (
              <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                Push status: {getLastPushError()}
              </p>
            ) : null}

            {quietHours.enabled ? (
              <div className="space-y-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800/80">
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Start (IST)
                    </span>
                    <input
                      type="time"
                      value={quietHours.start}
                      onChange={(e) => updateQuietHours({ ...quietHours, start: e.target.value })}
                      className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      End (IST)
                    </span>
                    <input
                      type="time"
                      value={quietHours.end}
                      onChange={(e) => updateQuietHours({ ...quietHours, end: e.target.value })}
                      className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </label>
                </div>
                {isQuietNow ? (
                  <p className="rounded-lg bg-[#eedee9]/70 px-2.5 py-1.5 text-xs font-semibold text-[#4d2043] dark:bg-[#341c2f] dark:text-[#e5b7db]">
                    Quiet hours are active right now — alerts deliver silently to your inbox.
                  </p>
                ) : null}
              </div>
            ) : null}

            {myClubs.length > 0 ? (
              <div className="space-y-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800/80">
                <p className="type-overline text-slate-500 dark:text-slate-400">Per-club alerts</p>
                {myClubs.map(({ club, membership }) => {
                  const level: ClubAlertLevel =
                    membership.alertLevel ?? (membership.muted ? 'muted' : 'all');
                  return (
                    <div
                      key={`alert-${club.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {club.name}
                      </span>
                      <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                        {(
                          [
                            { id: 'all', label: 'All' },
                            { id: 'pinned_only', label: 'Pinned' },
                            { id: 'muted', label: 'Muted' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setClubAlertLevel(club.id, opt.id)}
                            className={`font-ui min-h-7 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                              level === opt.id
                                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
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
            <Button
              variant="secondary"
              onClick={() => setConfirmSignOut(true)}
            >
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

          <ConfirmDialog
            open={confirmSignOut}
            title="Sign out?"
            message="You will need to complete sign-in again to view your clubs and registrations."
            confirmLabel="Sign out"
            danger={false}
            onCancel={() => setConfirmSignOut(false)}
            onConfirm={() => {
              setConfirmSignOut(false);
              signOut();
              navigate('/onboarding', { replace: true });
            }}
          />
        </>
      )}
    </div>
  );
}

export function MyRegistrationsPage() {
  const { currentUser, registrations, events } = useApp();

  const myRegs = currentUser
    ? registrations.filter((r) => r.userId === currentUser.id)
    : [];

  return (
    <div className="space-y-5">
      <PageHeader title="My registrations" subtitle="Track seats, teams and payment approvals." />

      <ListStateGuard
        state="ready"
        isEmpty={myRegs.length === 0}
        emptyTitle="No registrations yet"
        emptyBody="Pick an upcoming event or workshop to reserve your seat."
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
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const shown = filter === 'unread' ? notifications.filter((item) => !item.readAt) : notifications;

  return (
    <div className="space-y-5">
      <PageHeader
        overline="Inbox"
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

      {currentUser && notifications.length > 0 ? (
        <div className="flex gap-1.5" role="tablist" aria-label="Notification filter">
          {(
            [
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`font-ui min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
                filter === tab.id
                  ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                  : 'glass-surface border text-slate-700 dark:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      ) : null}

      {!currentUser ? (
        <Card className="space-y-3">
          <p className="text-base text-slate-600 dark:text-slate-400">
            Complete onboarding to view your notifications.
          </p>
          <Link
            to="/onboarding?next=/notifications"
            className="btn-forest inline-flex min-h-12 items-center rounded-xl px-4 font-semibold text-white"
          >
            Set up profile
          </Link>
        </Card>
      ) : shown.length === 0 ? (
        <Card>
          <p className="text-base text-slate-600 dark:text-slate-400">
            {filter === 'unread' ? 'All caught up — no unread alerts.' : 'No notifications yet.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {shown.map((item) => (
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
                    : 'border-[#b84a27]/40 bg-[#f6e1d9]/45 dark:border-[#e07b55]/45 dark:bg-[#331c15]/60'
                }
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold">{item.title}</h2>
                  {!item.readAt ? (
                    <span className="mt-1 rounded-full bg-[#b84a27] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      New
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{item.body}</p>
                <p className="mt-2 text-xs text-slate-500">{formatIstTimestamp(item.createdAt)}</p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SavedItemsPage() {
  const { bookmarks, posts, events, toggleBookmark } = useApp();
  const [tab, setTab] = useState<'posts' | 'events'>('posts');

  const savedPosts = bookmarks
    .filter((b) => b.targetType === 'post')
    .map((b) => posts.find((p) => p.id === b.targetId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p && !p.deletedAt));

  const savedEvents = bookmarks
    .filter((b) => b.targetType === 'event')
    .map((b) => events.find((e) => e.id === b.targetId))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  return (
    <div className="space-y-5">
      <PageHeader
        overline="Bookmarks"
        title="Saved"
        subtitle="Keep rulebooks, shortlists, and upcoming events one tap away."
      />

      <div className="flex gap-1.5" role="tablist" aria-label="Saved item filter">
        {(
          [
            { id: 'posts', label: `Notices (${savedPosts.length})` },
            { id: 'events', label: `Events (${savedEvents.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`font-ui min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                : 'glass-surface border text-slate-700 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'posts' ? (
        savedPosts.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              No saved notices yet. Tap the bookmark icon on any notice to keep it here.
            </p>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {savedPosts.map((post) => (
              <Card key={post.id} className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/clubs/${post.hostSlug}`} className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#1b4d3e] dark:text-[#78be9f]">
                      {post.hostName}
                    </p>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                      {post.title}
                    </h2>
                  </Link>
                  <button
                    type="button"
                    aria-label="Remove saved notice"
                    onClick={() => toggleBookmark('post', post.id)}
                    className="rounded-lg p-1.5 text-[#b07414] hover:bg-slate-100 dark:text-[#e2b04b] dark:hover:bg-slate-800"
                  >
                    <Bookmark className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  </button>
                </div>
                <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                  {post.body}
                </p>
                <p className="text-[11px] text-slate-500">{formatIstTimestamp(post.createdAt)}</p>
              </Card>
            ))}
          </div>
        )
      ) : savedEvents.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No saved events yet. Tap Save on any event page to bookmark it.
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {savedEvents.map((ev) => (
            <Card key={ev.id} className="flex items-start justify-between gap-3">
              <Link to={`/events/${ev.id}`} className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#215e5d] dark:text-[#7bc0bd]">
                  {ev.hostName}
                </p>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                  {ev.title}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {formatIstDateTime(ev.startsAt)} • {ev.venue}
                </p>
              </Link>
              <button
                type="button"
                aria-label="Remove saved event"
                onClick={() => toggleBookmark('event', ev.id)}
                className="rounded-lg p-1.5 text-[#b07414] hover:bg-slate-100 dark:text-[#e2b04b] dark:hover:bg-slate-800"
              >
                <Bookmark className="h-4 w-4" fill="currentColor" aria-hidden="true" />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
