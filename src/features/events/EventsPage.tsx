import { useRef, useState } from 'react';
import { Archive, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/store';
import { FestLogo } from '../../components/EntityLogo';
import { EventPosterIcon } from '../../components/EventPosterIcon';
import { Card, ListStateGuard, PageHeader } from '../../components/ui/Primitives';
import { usePageEntrance } from '../../lib/animations';
import { formatCountdownLabel, formatIstDateTime } from '../../lib/dates';
import { getFestWorldPalette } from '../fests/FestsPages';

export function EventsPage() {
  const { editions, events, listViewState, setListViewState } = useApp();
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
    <div ref={rootRef} className="space-y-4">
      <div data-anim="header">
        <PageHeader
          title="Events"
          subtitle="Fests and standalone flagship campus events — tap any card to open its themed world."
          action={
            <Link
              to="/archive"
              className="font-ui inline-flex min-h-8 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Archive
            </Link>
          }
        />
      </div>

      <ListStateGuard
        state={listViewState}
        isEmpty={activeEditions.length === 0 && standaloneEvents.length === 0}
        emptyTitle="No fests or flagship events yet"
        emptyBody="Check the archive for past editions or check back soon."
        onRetry={() => setListViewState('ready')}
        emptyAction={
          <Link
            to="/archive"
            className="inline-flex min-h-9 items-center rounded-xl bg-blue-700 px-3.5 text-sm font-semibold text-white"
          >
            Open Archive
          </Link>
        }
      >
        <div className="space-y-4">
          {activeEditions.length > 0 ? (
            <section className="space-y-2.5">
              <h2 className="font-ui text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Fests
              </h2>
              <div data-anim="stagger" className="grid gap-3">
                {activeEditions.map((ed) => {
                  const world = getFestWorldPalette(ed.festSlug, ed.year, ed.theme.primary, ed.theme.accent);
                  const countdown = formatCountdownLabel(ed.startsOn, nowMs);
                  const surfaceClass =
                    ed.festSlug === 'dequinox' && ed.year === 2027
                      ? 'world-velvet-surface'
                      : ed.festSlug === 'tachyon' && ed.year === 2027
                        ? 'world-blueprint-surface'
                        : '';
                  return (
                    <Link
                      key={ed.id}
                      to={`/fests/${ed.festSlug}/${ed.year}`}
                      className={`card-interactive relative block overflow-hidden rounded-2xl border shadow-sm ${surfaceClass}`}
                      style={{
                        borderColor: world.heroFrameColor,
                        backgroundColor: world.surfaceBg,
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
            <section className="space-y-2.5">
              <h2 className="font-ui text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Standalone events
              </h2>
              <div data-anim="stagger" className="grid gap-3">
                {standaloneEvents.map((ev) => {
                  const isPast = new Date(ev.endsAt).getTime() < nowMs;
                  const isCinema = ev.title.toLowerCase().includes('cine sanskriti');
                  const countdown = formatCountdownLabel(ev.startsAt, nowMs);
                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="card-interactive relative block overflow-hidden rounded-2xl border shadow-sm"
                      style={{
                        borderColor: 'rgba(232, 189, 102, 0.58)',
                        backgroundColor: '#201105',
                        color: '#f8f0df',
                      }}
                    >
                      {isCinema ? <div className="world-cinema-strip" aria-hidden="true" /> : null}
                      {ev.bannerUrl || isCinema ? (
                        <img
                          src={ev.bannerUrl || '/themes/cine-sanskriti-cinema.webp'}
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover object-center"
                        />
                      ) : null}
                      <div
                        className={`relative p-4 sm:p-5 ${!ev.bannerUrl && !isCinema ? 'world-cinema-surface' : ''}`}
                        style={
                          ev.bannerUrl || isCinema
                            ? {
                                background:
                                  'linear-gradient(180deg, rgba(24,12,4,0.28) 0%, rgba(28,14,5,0.68) 56%, rgba(20,10,3,0.92) 100%)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="font-ui inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                style={{ backgroundColor: '#e8bd66', color: '#241608' }}
                              >
                                {isPast
                                  ? `${ev.hostName} • Past event`
                                  : isCinema
                                    ? 'Ref: Jan 31, 2026'
                                    : `${ev.hostName} • Standalone`}
                              </span>
                              {!isPast ? (
                                <span className="font-mono-tech rounded-full border border-[#e8bd66]/40 bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-[#f8f0df]">
                                  {countdown}
                                </span>
                              ) : null}
                            </div>
                            <h3 className="font-cinema mt-2 text-2xl font-bold tracking-wide sm:text-3xl">
                              {ev.title}
                            </h3>
                          </div>
                          <span
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e8bd66]/35"
                            style={{ backgroundColor: 'rgba(232,189,102,0.18)', color: '#f3d48c' }}
                            aria-hidden="true"
                          >
                            <EventPosterIcon icon={ev.posterIcon} className="h-6 w-6" />
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#ecdcc0] sm:text-sm">
                          {ev.description}
                        </p>
                        <div className="font-ui mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#f8f0df]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-[#e8bd66]" aria-hidden="true" />
                            {formatIstDateTime(ev.startsAt)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#e8bd66]" aria-hidden="true" />
                            {ev.venue}
                          </span>
                        </div>
                      </div>
                      {isCinema ? <div className="world-cinema-strip" aria-hidden="true" /> : null}
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </ListStateGuard>

      <Card className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
          Looking for regular club workshops? Find them inside each club page.
        </p>
        <Link
          to="/clubs"
          className="shrink-0 text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400 sm:text-sm"
        >
          Clubs
        </Link>
      </Card>
    </div>
  );
}
