import { useRef, useState } from 'react';
import { Archive, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { FestLogo } from '../../components/EntityLogo';
import { EventPosterIcon } from '../../components/EventPosterIcon';
import { Card, ListStateGuard, PageHeader } from '../../components/ui/Primitives';
import { usePageEntrance } from '../../lib/animations';
import { formatCountdownLabel, formatIstDateTime } from '../../lib/dates';
import { getHostAccent } from '../../lib/categoryColors';
import { getFestWorldPalette } from '../../lib/festWorld';

export function EventsPage() {
  const { editions, events } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  usePageEntrance(rootRef, []);
  const activeEditions = editions
    .filter((ed) => ed.status === 'published')
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));
  const standaloneEvents = events
    .filter(
      (ev) =>
        ev.editionId === null &&
        ev.kind === 'event' &&
        !ev.membersOnly &&
        ev.status !== 'draft' &&
        new Date(ev.endsAt).getTime() >= nowMs,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <div ref={rootRef} className="space-y-6">
      <div data-anim="header">
        <PageHeader
          overline="Campus calendar"
          title="Events"
          subtitle="Fests and standalone flagship campus events."
          action={
            <Link
              to="/archive"
              className="font-ui inline-flex min-h-10 items-center gap-2 rounded-full border border-[#7a2238]/25 bg-[#f1dce2] px-4 text-xs font-semibold text-[#5e1528] hover:opacity-90 dark:border-[#c9617a]/35 dark:bg-[#3b1923] dark:text-[#ebb2c0]"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Archive
            </Link>
          }
        />
      </div>

      <ListStateGuard
        state="ready"
        isEmpty={activeEditions.length === 0 && standaloneEvents.length === 0}
        emptyTitle="No fests or flagship events yet"
        emptyBody="Check the archive for past editions or check back soon."
        emptyAction={
          <Link
            to="/archive"
            className="inline-flex min-h-9 items-center rounded-xl bg-blue-700 px-3.5 text-sm font-semibold text-white"
          >
            Open Archive
          </Link>
        }
      >
        <div className="space-y-6">
          {activeEditions.length > 0 ? (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
                <span className="h-4 w-1 rounded-full bg-[#b84a27] dark:bg-[#e07b55]" aria-hidden="true" />
                <h2 className="type-overline text-[#8f3518] dark:text-[#e89575]">
                  Flagship fests
                </h2>
              </div>
              <div data-anim="stagger" className="grid gap-4">
                {activeEditions.map((ed) => {
                  const world = getFestWorldPalette(ed.festSlug, ed.year, ed.theme.primary, ed.theme.accent);
                  const countdown = formatCountdownLabel(ed.startsOn, nowMs);
                  return (
                    <Link
                      key={ed.id}
                      to={`/fests/${ed.festSlug}/${ed.year}`}
                      className="card-interactive relative block overflow-hidden rounded-2xl border shadow-sm"
                      style={{
                        borderColor: world.heroFrameColor,
                        backgroundColor: world.cardBg,
                        color: world.textPrimary,
                      }}
                    >
                      {world.heroImage ? (
                        <img
                          src={world.heroImage}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover object-center"
                        />
                      ) : null}
                      <div className="relative p-4 sm:p-5" style={{ background: world.heroOverlay }}>
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="font-ui inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                style={{ backgroundColor: world.accent, color: world.accentText }}
                              >
                                {ed.themeName}
                              </span>
                              <span className="font-mono-tech rounded-full border border-white/25 bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white">
                                {countdown}
                              </span>
                            </div>
                            {ed.logoUrl ? (
                              <img
                                src={ed.logoUrl}
                                alt={`${ed.festName} ${ed.year}`}
                                className="mt-2.5 h-11 w-auto max-w-[200px] object-contain"
                              />
                            ) : (
                              <h3
                                className={`mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl ${
                                  ed.festSlug === 'tachyon' && ed.year === 2027
                                    ? 'font-mono-tech uppercase'
                                    : 'font-editorial'
                                }`}
                              >
                                {ed.festName} {ed.year}
                              </h3>
                            )}
                          </div>
                          {!ed.logoUrl ? (
                            <FestLogo
                              festSlug={ed.festSlug}
                              festName={ed.festName}
                              bgColor={world.accent}
                              fgColor={world.accentText}
                              size={46}
                            />
                          ) : null}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed sm:text-sm" style={{ color: world.textMuted }}>
                          {ed.tagline}
                        </p>
                        <p className="font-ui mt-2.5 text-xs font-semibold" style={{ color: world.accent }}>
                          {ed.startsOn} to {ed.endsOn} • Enter fest
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}

          {standaloneEvents.length > 0 ? (
            <section className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
                <span className="h-4 w-1 rounded-full bg-[#c2841f] dark:bg-[#e2b04b]" aria-hidden="true" />
                <h2 className="type-overline text-[#87580a] dark:text-[#ebd08a]">
                  Standalone events
                </h2>
              </div>
              <div data-anim="stagger" className="grid gap-4">
                {standaloneEvents.map((ev) => {
                  const isPast = new Date(ev.endsAt).getTime() < nowMs;
                  const countdown = formatCountdownLabel(ev.startsAt, nowMs);
                  const isTbd = ev.description.toLowerCase().includes('not decided yet');
                  const accent = getHostAccent(ev.title + ev.hostName);
                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="card-interactive glass-surface relative block overflow-hidden rounded-2xl border text-slate-900 dark:text-slate-50"
                    >
                      <span
                        className={`block h-1.5 w-full ${accent.stripClass}`}
                        aria-hidden="true"
                      />
                      {ev.bannerUrl ? (
                        <img
                          src={ev.bannerUrl}
                          alt=""
                          className="h-32 w-full object-cover object-center"
                        />
                      ) : null}
                      <div className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`font-ui inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${accent.badgeClass}`}>
                                {isPast
                                  ? `${ev.hostName} • Past event`
                                  : isTbd
                                    ? `${ev.hostName} • Theme TBD`
                                    : `${ev.hostName} • Standalone`}
                              </span>
                              {!isPast ? (
                                <span className="font-mono-tech rounded-full bg-[#f5e8cc] px-2 py-0.5 text-[10px] font-semibold text-[#6d4506] dark:bg-[#3b2c12] dark:text-[#f2cf84]">
                                  {countdown}
                                </span>
                              ) : null}
                            </div>
                            <h3 className="font-editorial mt-2 text-2xl font-bold tracking-tight">
                              {ev.title}
                            </h3>
                          </div>
                          <span
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                            style={{ background: accent.headerGradient }}
                            aria-hidden="true"
                          >
                            <EventPosterIcon icon={ev.posterIcon} className="h-5 w-5" />
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                          {ev.description}
                        </p>
                        <div className="font-ui mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatIstDateTime(ev.startsAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {ev.venue}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </ListStateGuard>

      <Card className="flex items-center justify-between gap-3 border-[#215e5d]/25 bg-[#d9ebe9]/70 dark:border-[#5ea8a5]/30 dark:bg-[#152e2d]/70">
        <p className="text-xs font-medium text-[#154241] dark:text-[#b2e0dd] sm:text-sm">
          Looking for regular club workshops? Find them inside each club page.
        </p>
        <Link
          to="/clubs"
          className="font-ui shrink-0 rounded-full bg-[#215e5d] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Clubs
        </Link>
      </Card>
    </div>
  );
}
