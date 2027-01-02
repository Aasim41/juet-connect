import { useEffect, useState } from 'react';
import { Activity, Check, Plus, Shield, Trash2, UserPlus, X } from 'lucide-react';
import { useApp } from '../../app/useApp';
import { Badge, Button, Card } from '../../components/ui/Primitives';
import { backendApi } from '../../lib/api';
import { formatIstTimestamp } from '../../lib/dates';
import {
  clearTelemetryEvents,
  getTelemetryEvents,
  isSentryConfigured,
} from '../../lib/telemetry';
import type { TelemetryEvent } from '../../lib/telemetry';

interface SystemHealth {
  pg_net_enabled: boolean;
  pg_cron_enabled: boolean;
  push_secret_configured: boolean;
  cron_jobs_count: number;
  pending_notifications_count: number;
  device_tokens_count: number;
}

const PARENT_OPTIONS = [
  'JUET Youth Club (JYC)',
  'CSI Student Branch',
  'Tech Societies & Chapters',
  'Departmental Forums',
  'Innovation & Entrepreneurship',
];

export function AdminPage() {
  const {
    role,
    clubs,
    memberships,
    posts,
    readReceipts,
    events,
    reports,
    auditLog,
    roleRequests,
    settings,
    createClub,
    assignCoordinator,
    removeCoordinator,
    decideRoleRequest,
    resolveReport,
    updateAllowedDomains,
  } = useApp();

  const [clubName, setClubName] = useState('');
  const [clubParent, setClubParent] = useState('JUET Youth Club (JYC)');
  const [clubCategory, setClubCategory] = useState('Tech');
  const [clubSummary, setClubSummary] = useState('');
  const [clubPolicy, setClubPolicy] = useState<'open' | 'approval'>('open');
  const [assigningClubId, setAssigningClubId] = useState<string | null>(null);
  const [coordName, setCoordName] = useState('');
  const [coordEmail, setCoordEmail] = useState('');
  const [domainsInput, setDomainsInput] = useState(settings.allowedEmailDomains.join(', '));
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryEvent[]>(() => getTelemetryEvents());

  useEffect(() => {
    if (role !== 'admin' || !backendApi.isReady) return;
    let active = true;
    void backendApi.getSystemHealthAdmin().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setHealthError('Apply migration 0011 to enable live push/cron health diagnostics.');
      } else if (data) {
        setHealth(data as SystemHealth);
      }
    });
    return () => {
      active = false;
    };
  }, [role]);

  if (role !== 'admin') {
    return (
      <Card className="py-10 text-center">
        <Shield className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
        <p className="mt-2 text-lg font-bold">Admin access required</p>
        <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
          This panel is restricted to app administrators.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="profile-hero-banner rounded-2xl p-5 text-white shadow-md">
        <p className="type-overline text-[#f5d590]">Administration</p>
        <h1 className="type-headline mt-1 text-white">Admin panel</h1>
        <p className="mt-1 text-xs text-stone-200">
          Role approvals, clubs, reports, domains and audit log.
        </p>
      </div>

      {/* Overview analytics */}
      {(() => {
        const activeNotices = posts.filter((p) => !p.deletedAt);
        const totalReads = readReceipts.length;
        const avgReadPct =
          activeNotices.length > 0 && memberships.length > 0
            ? Math.min(100, Math.round((totalReads / Math.max(1, activeNotices.length)) * 100))
            : 0;
        const pendingRoleCount = roleRequests.filter((r) => r.status === 'pending').length;
        const openReportCount = reports.filter((r) => !r.resolved).length;
        const categoryCounts = Array.from(new Set(clubs.map((c) => c.category)))
          .map((cat) => ({ cat, count: clubs.filter((c) => c.category === cat).length }))
          .sort((a, b) => b.count - a.count);

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <Card className="border-[#215e5d]/30 bg-[#d9ebe9]/55 text-center dark:border-[#5ea8a5]/30 dark:bg-[#173332]/60">
                <p className="font-editorial text-2xl font-bold text-[#154241] dark:text-[#a8dcd9]">{clubs.length}</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Active clubs</p>
              </Card>
              <Card className="border-[#b84a27]/30 bg-[#f6e1d9]/55 text-center dark:border-[#e07b55]/30 dark:bg-[#331c15]/60">
                <p className="font-editorial text-2xl font-bold text-[#842f15] dark:text-[#f2b59d]">{events.length}</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Events</p>
              </Card>
              <Card className="border-[#1b4d3e]/30 bg-[#dfece5]/55 text-center dark:border-[#52997c]/30 dark:bg-[#19332a]/60">
                <p className="font-editorial text-2xl font-bold text-[#143d30] dark:text-[#b4decb]">{activeNotices.length}</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Notices</p>
              </Card>
              <Card className="border-[#c2841f]/30 bg-[#f5e8cc]/55 text-center dark:border-[#e2b04b]/30 dark:bg-[#3b2c12]/60">
                <p className="font-editorial text-2xl font-bold text-[#6d4506] dark:text-[#f2cf84]">{avgReadPct}%</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Read rate</p>
              </Card>
              <Card className="border-[#643159]/30 bg-[#eedee9]/55 text-center dark:border-[#bd79ae]/30 dark:bg-[#341c2f]/60">
                <p className="font-editorial text-2xl font-bold text-[#4d2043] dark:text-[#e5b7db]">{pendingRoleCount}</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Role requests</p>
              </Card>
              <Card className="border-[#7a2238]/30 bg-[#f1dce2]/55 text-center dark:border-[#c9617a]/30 dark:bg-[#3b1923]/60">
                <p className="font-editorial text-2xl font-bold text-[#5e1528] dark:text-[#ebb2c0]">{openReportCount}</p>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Open reports</p>
              </Card>
            </div>
            {categoryCounts.length > 0 ? (
              <Card className="space-y-2">
                <p className="type-overline text-slate-500 dark:text-slate-400">Club breakdown</p>
                <div className="flex flex-wrap gap-1.5">
                  {categoryCounts.map((item) => (
                    <span
                      key={item.cat}
                      className="font-ui rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {item.cat}: {item.count}
                    </span>
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        );
      })()}

      {/* Role requests */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">
          Role requests ({roleRequests.filter((r) => r.status === 'pending').length} pending)
        </h2>
        {roleRequests.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-600 dark:text-slate-400">No role requests yet.</p>
          </Card>
        ) : (
          roleRequests.map((req) => (
            <Card key={req.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  {req.userName}{' '}
                  <Badge tone={req.requestedRole === 'coordinator' ? 'teal' : 'terracotta'}>
                    {req.requestedRole}
                  </Badge>
                </p>
                <p className="text-xs text-slate-500">
                  {req.targetName} • {req.enrolmentNo ?? req.email}
                </p>
              </div>
              {req.status === 'pending' ? (
                <div className="flex gap-2">
                  <Button onClick={() => decideRoleRequest(req.id, true)} className="min-h-10 text-xs">
                    Approve
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => decideRoleRequest(req.id, false)}
                    className="min-h-10 text-xs"
                  >
                    Decline
                  </Button>
                </div>
              ) : (
                <Badge tone={req.status === 'approved' ? 'green' : 'red'}>{req.status}</Badge>
              )}
            </Card>
          ))
        )}
      </section>

      {/* Create club */}
      <Card>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createClub({
              name: clubName,
              parentBody: clubParent,
              category: clubCategory,
              summary: clubSummary,
              joinPolicy: clubPolicy,
            });
            setClubName('');
            setClubSummary('');
          }}
        >
          <h2 className="text-lg font-bold">Create club</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              placeholder="Club name"
              className="min-h-12 rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
            />
            <select
              value={clubCategory}
              onChange={(e) => setClubCategory(e.target.value)}
              className="min-h-12 rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="Tech">Tech</option>
              <option value="Cultural">Cultural</option>
              <option value="Literary">Literary</option>
              <option value="Media">Media</option>
              <option value="Sports">Sports</option>
              <option value="Entrepreneurship">Entrepreneurship</option>
            </select>
          </div>
          <select
            value={clubParent}
            onChange={(e) => setClubParent(e.target.value)}
            aria-label="Parent umbrella body"
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {PARENT_OPTIONS.map((parent) => (
              <option key={parent} value={parent}>
                {parent}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={clubSummary}
            onChange={(e) => setClubSummary(e.target.value)}
            placeholder="One-line summary"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
          />
          <select
            value={clubPolicy}
            onChange={(e) => setClubPolicy(e.target.value as 'open' | 'approval')}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="open">Open join</option>
            <option value="approval">Approval required</option>
          </select>
          <Button type="submit">
            <Plus className="h-5 w-5" aria-hidden="true" />
            Add club
          </Button>
        </form>
      </Card>

      {/* Coordinators per wing */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">Coordinators per wing</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Each club or wing has its own independent coordinator — access never crosses into sibling wings.
          </p>
        </div>
        <div className="space-y-3">
          {Array.from(new Set(clubs.map((c) => c.parentBody || 'Campus Clubs'))).map((group) => {
            const groupClubs = clubs.filter((c) => (c.parentBody || 'Campus Clubs') === group);
            return (
              <Card key={group} className="space-y-2 p-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {group} ({groupClubs.length})
                </p>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {groupClubs.map((club) => {
                    const coords = memberships.filter(
                      (m) => m.clubId === club.id && m.role === 'coordinator' && m.status === 'approved',
                    );
                    const isOpen = assigningClubId === club.id;
                    return (
                      <div key={club.id} className="space-y-2 py-2.5 first:pt-1 last:pb-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold leading-tight">{club.name}</p>
                            {coords.length > 0 ? (
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {coords.map((coord) => (
                                  <span
                                    key={coord.userId}
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                                  >
                                    {coord.userName}
                                    <button
                                      type="button"
                                      aria-label={`Remove ${coord.userName} from ${club.name}`}
                                      onClick={() => removeCoordinator(club.id, coord.userId)}
                                      className="rounded-full p-0.5 hover:bg-emerald-200/70 dark:hover:bg-emerald-900"
                                    >
                                      <X className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Unassigned</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (isOpen) {
                                setAssigningClubId(null);
                              } else {
                                setAssigningClubId(club.id);
                                setCoordName('');
                                setCoordEmail('');
                              }
                            }}
                            className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            {isOpen ? 'Close' : 'Assign'}
                          </button>
                        </div>

                        {isOpen ? (
                          <form
                            className="flex flex-col gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/60"
                            onSubmit={(e) => {
                              e.preventDefault();
                              assignCoordinator(club.id, coordName, coordEmail);
                              setAssigningClubId(null);
                              setCoordName('');
                              setCoordEmail('');
                            }}
                          >
                            <input
                              type="text"
                              required
                              value={coordName}
                              onChange={(e) => setCoordName(e.target.value)}
                              placeholder="Student full name"
                              className="min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                            <input
                              type="email"
                              value={coordEmail}
                              onChange={(e) => setCoordEmail(e.target.value)}
                              placeholder="Email (optional, e.g. 241b123@juetguna.in)"
                              className="min-h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                            />
                            <Button type="submit" className="min-h-9 self-start px-3 text-xs">
                              Assign to wing
                            </Button>
                          </form>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Sign-in domains */}
      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Allowed email domains</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Leave empty to allow outside-college guests. Example: <span className="font-mono">juetguna.in</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={domainsInput}
            onChange={(e) => setDomainsInput(e.target.value)}
            placeholder="juetguna.in"
            className="min-h-12 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
          />
          <Button
            variant="secondary"
            onClick={() =>
              updateAllowedDomains(
                domainsInput
                  .split(',')
                  .map((d) => d.trim().toLowerCase())
                  .filter(Boolean),
              )
            }
          >
            Save
          </Button>
        </div>
      </Card>

      {/* Reports */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Reports</h2>
        {reports.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-600 dark:text-slate-400">No open reports.</p>
          </Card>
        ) : (
          reports.map((report) => (
            <Card key={report.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">{report.targetTitle}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {report.reason} • by {report.reporterName}
                </p>
              </div>
              {report.resolved ? (
                <Badge tone="green">Resolved</Badge>
              ) : (
                <Button variant="secondary" onClick={() => resolveReport(report.id)}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Mark resolved
                </Button>
              )}
            </Card>
          ))
        )}
      </section>

      {/* Backend & Push Health + Zero-PII Error Telemetry */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Activity className="h-5 w-5 text-[#1b4d3e] dark:text-[#78be9f]" aria-hidden="true" />
          System health &amp; diagnostics
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="space-y-2.5">
            <p className="type-overline text-slate-500 dark:text-slate-400">Push &amp; Cron (Supabase)</p>
            {health ? (
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span>pg_net extension</span>
                  <Badge tone={health.pg_net_enabled ? 'green' : 'red'}>
                    {health.pg_net_enabled ? 'Enabled' : 'Off'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>pg_cron extension</span>
                  <Badge tone={health.pg_cron_enabled ? 'green' : 'ochre'}>
                    {health.pg_cron_enabled ? 'Enabled' : 'Off'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Vault push_webhook_secret</span>
                  <Badge tone={health.push_secret_configured ? 'green' : 'ochre'}>
                    {health.push_secret_configured ? 'Configured' : 'Missing'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800">
                  <span>Active cron jobs</span>
                  <span className="font-mono-tech font-bold">{health.cron_jobs_count}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pending pushes</span>
                  <span className="font-mono-tech font-bold">{health.pending_notifications_count}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Registered devices</span>
                  <span className="font-mono-tech font-bold">{health.device_tokens_count}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {healthError ?? (backendApi.isReady ? 'Loading health status…' : 'Live backend unavailable.')}
              </p>
            )}
          </Card>

          <Card className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="type-overline text-slate-500 dark:text-slate-400">
                Error telemetry (no PII)
              </p>
              {telemetry.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    clearTelemetryEvents();
                    setTelemetry([]);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:underline dark:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear
                </button>
              ) : null}
            </div>
            <div className="flex items-center justify-between text-xs">
              <span>Sentry DSN forwarding</span>
              <Badge tone={isSentryConfigured() ? 'green' : 'neutral'}>
                {isSentryConfigured() ? 'Connected' : 'Local only'}
              </Badge>
            </div>
            {telemetry.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                No runtime errors captured on this device.
              </p>
            ) : (
              <ul className="max-h-40 space-y-1.5 overflow-y-auto text-[11px]">
                {telemetry.slice(0, 6).map((ev) => (
                  <li
                    key={ev.id}
                    className="rounded-lg bg-slate-100/80 px-2.5 py-1.5 dark:bg-slate-800/70"
                  >
                    <p className="font-mono-tech font-semibold text-slate-800 dark:text-slate-100">
                      {ev.kind} • {ev.route}
                    </p>
                    <p className="truncate text-slate-600 dark:text-slate-300">{ev.message}</p>
                    <p className="text-[10px] text-slate-400">{formatIstTimestamp(ev.timestamp)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </section>

      {/* Audit log */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Audit log</h2>
        {auditLog.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-600 dark:text-slate-400">No admin actions yet.</p>
          </Card>
        ) : (
          <Card className="divide-y divide-slate-100 p-0 dark:divide-slate-800">
            {auditLog.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>
                  <strong>{entry.actorName}</strong> {entry.action.replaceAll('_', ' ')} — {entry.target}
                </span>
                <span className="text-slate-500">{formatIstTimestamp(entry.createdAt)}</span>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
