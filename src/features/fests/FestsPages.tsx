import { useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  GraduationCap,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../../app/store';
import { FestLogo, logoBorderColor, logoSurfaceColor } from '../../components/EntityLogo';
import { EventCard } from '../../components/EventCard';
import { PostCard } from '../../components/PostCard';
import { Badge, Card, PageHeader } from '../../components/ui/Primitives';
import { useCountUpNumbers, usePageEntrance, useTabContentMotion } from '../../lib/animations';
import { FEST_DETAILS, SCHEDULE_REGISTRATION_MAP } from '../../lib/festDetails';
import { evaluateFestTheme } from '../../lib/theme';

interface FestWorldPalette {
  surfaceBg: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textMuted: string;
  pillIdleBg: string;
  pillIdleText: string;
  pillIdleBorder: string;
  accent: string;
  accentText: string;
  heroImage?: string;
  heroOverlay: string;
  heroKicker: string;
  heroFrameColor: string;
  serifTitle: boolean;
  isComicTheme?: boolean;
}

export function getFestWorldPalette(festSlug: string, year: number, primary: string, accent: string): FestWorldPalette {
  const check = evaluateFestTheme({ primary, accent });
  if (festSlug === 'tachyon' && year === 2027) {
    return {
      surfaceBg: 'transparent',
      cardBg: '#22201d',
      cardBorder: '#3d3932',
      textPrimary: '#f5f2eb',
      textMuted: '#bfb8aa',
      pillIdleBg: '#26231f',
      pillIdleText: '#efeae0',
      pillIdleBorder: '#433e36',
      accent: '#c9a25e',
      accentText: '#14120f',
      heroOverlay: 'linear-gradient(160deg, #2d2924 0%, #1c1a17 100%)',
      heroKicker: 'REF: OCT 29–31, 2026 • THEME & SCHEDULE TBD',
      heroFrameColor: 'rgba(201, 162, 94, 0.35)',
      serifTitle: true,
    };
  }
  if (festSlug === 'tachyon') {
    return {
      surfaceBg: 'transparent',
      cardBg: 'rgba(30, 23, 25, 0.9)',
      cardBorder: '#473630',
      textPrimary: '#f6efe4',
      textMuted: '#c5b4a2',
      pillIdleBg: 'rgba(36, 28, 29, 0.92)',
      pillIdleText: '#efe5d6',
      pillIdleBorder: '#473630',
      accent: '#e0842c',
      accentText: '#14100d',
      heroImage: '/themes/tachyon-2026-halloween.webp',
      heroOverlay: 'linear-gradient(180deg, rgba(21,15,18,0.22) 0%, rgba(21,15,18,0.58) 52%, rgba(15,11,13,0.94) 100%)',
      heroKicker: 'THE HAUNTED MANOR • HALLOWEEN EDITION',
      heroFrameColor: 'rgba(224, 132, 44, 0.58)',
      serifTitle: true,
    };
  }
  if (festSlug === 'dequinox' && year === 2027) {
    return {
      surfaceBg: 'transparent',
      cardBg: '#271e20',
      cardBorder: '#4a3539',
      textPrimary: '#f6f2ed',
      textMuted: '#cbbab7',
      pillIdleBg: '#2e2225',
      pillIdleText: '#f2ece7',
      pillIdleBorder: '#523b3f',
      accent: '#cfa65a',
      accentText: '#18110e',
      heroOverlay: 'linear-gradient(160deg, #3c2327 0%, #201618 100%)',
      heroKicker: 'REF: FEB 26–28, 2026 • THEME & SCHEDULE TBD',
      heroFrameColor: 'rgba(207, 166, 90, 0.35)',
      serifTitle: true,
    };
  }
  if (festSlug === 'dequinox' && year === 2026) {
    return {
      surfaceBg: 'transparent',
      cardBg: 'rgba(42, 16, 19, 0.92)',
      cardBorder: '#75272d',
      textPrimary: '#f7f1e6',
      textMuted: '#e2cbc4',
      pillIdleBg: 'rgba(50, 18, 22, 0.94)',
      pillIdleText: '#f7efe3',
      pillIdleBorder: '#75272d',
      accent: '#f4c41c',
      accentText: '#170b08',
      heroImage: '/themes/dequinox-2026-comic.svg',
      heroOverlay:
        'radial-gradient(circle, rgba(244,196,28,0.1) 1.15px, transparent 1.3px) 0 0 / 12px 12px, linear-gradient(180deg, rgba(84,14,18,0.24) 0%, rgba(56,10,14,0.66) 54%, rgba(25,7,8,0.94) 100%)',
      heroKicker: 'JYC PRESENTS • MARVEL EDITION',
      heroFrameColor: '#f3eadb',
      serifTitle: false,
      isComicTheme: true,
    };
  }
  return {
    surfaceBg: '#1c1816',
    cardBg: '#28221f',
    cardBorder: '#453b35',
    textPrimary: '#f5f1ea',
    textMuted: '#c8bfb5',
    pillIdleBg: '#2d2623',
    pillIdleText: '#f0ebe3',
    pillIdleBorder: '#4d413b',
    accent,
    accentText: check.accentText,
    heroOverlay: `linear-gradient(160deg, ${primary} 0%, #1c1816 100%)`,
    heroKicker: `${festSlug.toUpperCase()} • ${year}`,
    heroFrameColor: 'rgba(255,255,255,0.28)',
    serifTitle: false,
  };
}

export function FestsPage() {
  const { editions } = useApp();
  const activeEditions = editions
    .filter((ed) => ed.status === 'published')
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));

  return (
    <div className="space-y-5">
      <Link
        to="/events"
        className="inline-flex min-h-12 items-center gap-1.5 text-base font-semibold text-slate-700 dark:text-slate-300"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Back to events
      </Link>
      <PageHeader title="Fests" subtitle="Each fest opens in its own dedicated themed world inside JUET Connect." />

      <div className="grid gap-4">
        {activeEditions.map((ed) => {
          const world = getFestWorldPalette(ed.festSlug, ed.year, ed.theme.primary, ed.theme.accent);
          return (
            <Link
              key={ed.id}
              to={`/fests/${ed.festSlug}/${ed.year}`}
              className="relative block overflow-hidden rounded-3xl border shadow-md transition-transform active:scale-[0.99]"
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
              <div className="relative p-5 sm:p-6" style={{ background: world.heroOverlay }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span
                      className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
                      style={{ backgroundColor: world.accent, color: world.accentText }}
                    >
                      {ed.themeName}
                    </span>
                    {ed.logoUrl ? (
                      <img
                        src={ed.logoUrl}
                        alt={`${ed.festName} ${ed.year}`}
                        className="mt-3 h-12 w-auto max-w-[220px] object-contain"
                      />
                    ) : (
                      <h2
                        className="mt-3 text-3xl font-extrabold tracking-tight"
                        style={world.serifTitle ? { fontFamily: 'Georgia, serif' } : undefined}
                      >
                        {ed.festName} {ed.year}
                      </h2>
                    )}
                  </div>
                  {!ed.logoUrl ? (
                    <FestLogo
                      festSlug={ed.festSlug}
                      festName={ed.festName}
                      bgColor={world.accent}
                      fgColor={world.accentText}
                      size={52}
                    />
                  ) : null}
                </div>
                <p className="mt-2 max-w-xl text-base" style={{ color: world.textMuted }}>
                  {ed.tagline}
                </p>
                <p className="mt-3 text-sm font-medium" style={{ color: world.textPrimary }}>
                  {ed.startsOn} to {ed.endsOn} • Enter fest
                </p>
              </div>
            </Link>
          );
        })}
      </div>

      <Link
        to="/archive"
        className="inline-flex min-h-12 items-center gap-2 text-base font-semibold text-blue-700 hover:underline dark:text-blue-400"
      >
        <Archive className="h-5 w-5" aria-hidden="true" />
        Browse past editions in Archive
      </Link>
    </div>
  );
}

type FestTab = 'schedule' | 'guests' | 'merch' | 'team' | 'gallery' | 'notices' | 'about';

export function FestEditionPage() {
  const { slug, year } = useParams<{ slug: string; year: string }>();
  const { editions, events, posts, role } = useApp();
  const [activeTab, setActiveTab] = useState<FestTab>('schedule');
  const [dayFilter, setDayFilter] = useState<'all' | 'day1' | 'day2' | 'day3'>('all');
  const [regOnly, setRegOnly] = useState(false);
  const [scheduleQuery, setScheduleQuery] = useState('');
  const [wingFilter, setWingFilter] = useState('All');
  const [merchSide, setMerchSide] = useState<'front' | 'back'>('front');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const tabPanelRef = useRef<HTMLDivElement | null>(null);
  usePageEntrance(rootRef, [slug, year]);
  useCountUpNumbers(rootRef, [slug, year]);
  useTabContentMotion(tabPanelRef, activeTab);

  const edition = editions.find((ed) => ed.festSlug === slug && String(ed.year) === year);
  if (!edition) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Fest edition not found</p>
        <Link to="/fests" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white">
          See all fests
        </Link>
      </Card>
    );
  }

  const world = getFestWorldPalette(edition.festSlug, edition.year, edition.theme.primary, edition.theme.accent);
  const check = evaluateFestTheme(edition.theme);
  const detail = FEST_DETAILS[edition.id];
  const regEvents = events
    .filter((e) => e.editionId === edition.id && e.status !== 'draft')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const editionPosts = posts.filter(
    (p) => p.editionId === edition.id && (!p.deletedAt || role === 'admin'),
  );

  const schedule = detail?.schedule ?? [];
  const filteredSchedule = schedule.filter((item) => {
    if (dayFilter !== 'all' && item.day !== dayFilter) return false;
    if (regOnly && !SCHEDULE_REGISTRATION_MAP[item.id]) return false;
    const q = scheduleQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.clubLabel.toLowerCase().includes(q) ||
      item.venue.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q)
    );
  });

  const teamMembers = detail?.teamMembers ?? [];
  const filteredTeam =
    wingFilter === 'All'
      ? teamMembers
      : teamMembers.filter((member) => member.department === wingFilter);

  const worldPillStyle = (active: boolean): React.CSSProperties =>
    active
      ? {
          backgroundColor: world.accent,
          color: world.accentText,
          borderColor: world.accent,
        }
      : {
          backgroundColor: world.pillIdleBg,
          color: world.pillIdleText,
          borderColor: world.pillIdleBorder,
        };

  const tabs: Array<{ id: FestTab; label: string }> = [
    { id: 'schedule', label: `Schedule (${schedule.length || regEvents.length})` },
  ];
  if (detail && detail.guests.length > 0) {
    tabs.push({ id: 'guests', label: `${detail.guestsLabel} (${detail.guests.length})` });
  }
  if (detail?.merch) {
    tabs.push({ id: 'merch', label: `Merch (Rs. ${detail.merch.priceInr})` });
  }
  if (detail && detail.teamMembers.length > 0) {
    tabs.push({ id: 'team', label: `Team (${detail.teamMembers.length})` });
  }
  if (detail && detail.gallery.length > 0) {
    tabs.push({ id: 'gallery', label: `Gallery (${detail.gallery.length})` });
  }
  tabs.push({ id: 'notices', label: `Notices (${editionPosts.length})` });
  tabs.push({ id: 'about', label: 'About' });

  const heroSurfaceClass = world.isComicTheme
    ? 'world-comic-card world-comic-halftone rounded-2xl'
    : edition.festSlug === 'tachyon' && edition.year === 2027
      ? 'world-blueprint-surface rounded-2xl border'
      : edition.festSlug === 'dequinox' && edition.year === 2027
        ? 'world-velvet-surface rounded-3xl border'
        : 'rounded-3xl border';

  return (
    <div
      ref={rootRef}
      className="space-y-4 pb-6 pt-1 sm:space-y-5"
      style={{ color: world.textPrimary }}
    >
      <Link
        data-anim="header"
        to={edition.status === 'archived' ? '/archive' : '/events'}
        className="font-ui inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold"
        style={{ color: world.accent }}
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        {edition.status === 'archived' ? 'Back to archive' : 'Back to events'}
      </Link>

      {/* Atmospheric cinematic hero banner unique to each fest & edition */}
      <div
        data-anim="hero"
        className={`relative overflow-hidden shadow-lg ${heroSurfaceClass}`}
        style={{ borderColor: world.isComicTheme ? undefined : world.heroFrameColor }}
      >
        {world.heroImage ? (
          <img
            src={world.heroImage}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-center ${
              edition.festSlug === 'tachyon' && edition.year === 2026 ? 'world-candle-breath' : ''
            }`}
          />
        ) : null}

        {edition.festSlug === 'tachyon' && edition.year === 2027 ? (
          <>
            <span className="font-mono-tech pointer-events-none absolute left-2 top-1.5 text-xs font-bold" style={{ color: world.accent }} aria-hidden="true">+</span>
            <span className="font-mono-tech pointer-events-none absolute right-2 top-1.5 text-xs font-bold" style={{ color: world.accent }} aria-hidden="true">+</span>
            <span className="font-mono-tech pointer-events-none absolute bottom-1.5 left-2 text-xs font-bold" style={{ color: world.accent }} aria-hidden="true">+</span>
            <span className="font-mono-tech pointer-events-none absolute bottom-1.5 right-2 text-xs font-bold" style={{ color: world.accent }} aria-hidden="true">+</span>
          </>
        ) : null}

        <div className="relative p-5 sm:p-7" style={{ background: world.heroOverlay }}>
          {/* Editorial corner frame lines */}
          <div
            className={`pointer-events-none absolute inset-3 border ${
              world.isComicTheme ? 'rounded-xl border-2 border-dashed opacity-45' : 'rounded-2xl'
            }`}
            style={{ borderColor: world.heroFrameColor }}
            aria-hidden="true"
          />

          <div className="relative space-y-4 p-1 sm:p-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block px-3 py-1 text-xs font-extrabold uppercase tracking-widest ${
                  world.isComicTheme
                    ? 'font-comic-sub -skew-x-6 rounded-sm border-2 border-[#170b08]'
                    : edition.festSlug === 'tachyon' && edition.year === 2027
                      ? 'font-mono-tech rounded-md border border-[#d99338]/40'
                      : 'font-ui rounded-full'
                }`}
                style={{ backgroundColor: world.accent, color: world.accentText }}
              >
                {world.heroKicker}
              </span>
              {edition.status === 'archived' ? (
                <span className="font-ui rounded-full border border-white/25 bg-black/50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                  Ended • Past edition
                </span>
              ) : null}
            </div>

            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                {edition.logoUrl ? (
                  <>
                    <img
                      src={edition.logoUrl}
                      alt=""
                      className="h-20 w-full max-w-[290px] object-contain object-left sm:h-24"
                    />
                    <h1 className="sr-only">
                      {edition.festName} {edition.year}
                    </h1>
                  </>
                ) : world.isComicTheme ? (
                  <div className="space-y-2.5">
                    <h1 className="world-comic-title flex flex-nowrap items-center gap-1 whitespace-nowrap text-4xl uppercase italic leading-none sm:gap-1.5 sm:text-6xl">
                      <span>DEQUIN</span>
                      <span
                        className="font-comic-sub inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#170b08] text-base font-black not-italic sm:h-12 sm:w-12 sm:text-xl"
                        style={{
                          backgroundColor: world.accent,
                          color: world.accentText,
                          boxShadow: '2px 2px 0 #100606',
                          textShadow: 'none',
                        }}
                      >
                        {String(edition.year).slice(-2)}
                      </span>
                      <span>X</span>
                    </h1>
                    <div
                      className="font-comic-sub inline-flex items-center border-2 px-3 py-1 text-xs font-bold uppercase tracking-widest sm:text-sm"
                      style={{
                        borderColor: world.heroFrameColor,
                        backgroundColor: 'rgba(20, 8, 9, 0.82)',
                        color: '#f7f1e6',
                        boxShadow: '3px 3px 0 #100606',
                      }}
                    >
                      26 – 27 – 28 FEBRUARY {edition.year}
                    </div>
                  </div>
                ) : (
                  <h1
                    className={`text-4xl font-extrabold tracking-tight sm:text-5xl ${
                      edition.festSlug === 'tachyon' && edition.year === 2027
                        ? 'font-mono-tech uppercase'
                        : 'font-editorial'
                    }`}
                  >
                    {edition.festName} {edition.year}
                  </h1>
                )}
                <p className="mt-2.5 max-w-xl text-base leading-relaxed" style={{ color: world.textMuted }}>
                  {edition.tagline}
                </p>
              </div>
              {!edition.logoUrl ? (
                <FestLogo
                  festSlug={edition.festSlug}
                  festName={edition.festName}
                  bgColor={world.accent}
                  fgColor={world.accentText}
                  size={64}
                />
              ) : null}
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium" style={{ color: world.textPrimary }}>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" style={{ color: world.accent }} aria-hidden="true" />
                {edition.startsOn} to {edition.endsOn}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0" style={{ color: world.accent }} aria-hidden="true" />
                {edition.venue}
              </span>
            </div>

            {detail ? (
              <div
                className="grid grid-cols-4 gap-1.5 rounded-xl border px-2 py-2.5 text-center"
                style={{ backgroundColor: 'rgba(0,0,0,0.45)', borderColor: world.heroFrameColor }}
              >
                {detail.stats.map((s) => (
                  <div key={s.label}>
                    <p
                      data-countup={s.value}
                      className="font-ui text-base font-extrabold leading-tight sm:text-lg"
                      style={{ color: world.accent }}
                    >
                      {s.value}
                    </p>
                    <p className="text-[11px]" style={{ color: world.textMuted }}>
                      {s.label}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Compact swipeable themed fest tabs */}
      <div role="tablist" aria-label={`${edition.festName} sections`} className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={activeTab === item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className="min-h-9 shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors sm:text-sm"
            style={worldPillStyle(activeTab === item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div ref={tabPanelRef}>
      {activeTab === 'schedule' ? (
        <section className="space-y-4">
          {schedule.length > 0 && detail ? (
            <>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4"
                  style={{ color: world.textMuted }}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={scheduleQuery}
                  onChange={(e) => setScheduleQuery(e.target.value)}
                  placeholder="Search events, clubs or venues…"
                  className="min-h-10 w-full rounded-xl border pl-9 pr-3 text-sm placeholder:opacity-70"
                  style={{
                    backgroundColor: world.cardBg,
                    borderColor: world.cardBorder,
                    color: world.textPrimary,
                  }}
                />
              </div>

              <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setDayFilter('all')}
                  className="min-h-8 shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold"
                  style={worldPillStyle(dayFilter === 'all')}
                >
                  All ({schedule.length})
                </button>
                {edition.status !== 'archived' ? (
                  <button
                    type="button"
                    onClick={() => setRegOnly((prev) => !prev)}
                    className="min-h-8 shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold"
                    style={worldPillStyle(regOnly)}
                  >
                    Registration required
                  </button>
                ) : null}
                {detail.days.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDayFilter(d.id)}
                    className="min-h-8 shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold"
                    style={worldPillStyle(dayFilter === d.id)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {filteredSchedule.map((item) => {
                  const regInfo = SCHEDULE_REGISTRATION_MAP[item.id];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col rounded-xl border p-3.5"
                      style={{
                        backgroundColor: world.cardBg,
                        borderColor: world.cardBorder,
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[11px] font-bold"
                          style={{ backgroundColor: world.accent, color: world.accentText }}
                        >
                          {item.dayLabel}
                        </span>
                        {item.clubLogos.length > 0 ? (
                          <div className="flex shrink-0 items-center gap-1">
                            {item.clubLogos.slice(0, 3).map((logo) => (
                              <span
                                key={logo}
                                className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border p-1 shadow-sm"
                                style={{
                                  backgroundColor: logoSurfaceColor(logo),
                                  borderColor: logoBorderColor(logo),
                                }}
                              >
                                <img
                                  src={logo}
                                  alt=""
                                  className={`h-full w-full ${
                                    logo === '/logos/mozilla.png' ? 'object-cover' : 'object-contain'
                                  }`}
                                />
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <h3
                        className="mt-1.5 text-base font-bold leading-snug"
                        style={{
                          color: world.textPrimary,
                          fontFamily: world.serifTitle ? 'Georgia, serif' : undefined,
                        }}
                      >
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: world.textMuted }}>
                        {item.description}
                      </p>

                      <div className="mt-2.5 space-y-0.5 text-xs sm:text-sm" style={{ color: world.textMuted }}>
                        <p className="flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 shrink-0" style={{ color: world.accent }} aria-hidden="true" />
                          <span className="truncate">{item.clubLabel}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: world.accent }} aria-hidden="true" />
                          <span>{item.time}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: world.accent }} aria-hidden="true" />
                          <span className="truncate">{item.venue}</span>
                        </p>
                        {item.facultyInCharge ? (
                          <p className="flex items-start gap-1.5">
                            <GraduationCap
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              style={{ color: world.accent }}
                              aria-hidden="true"
                            />
                            <span className="line-clamp-2">{item.facultyInCharge}</span>
                          </p>
                        ) : null}
                      </div>

                      <div
                        className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
                        style={{ borderColor: world.cardBorder, marginTop: '0.65rem' }}
                      >
                        {edition.status === 'archived' ? (
                          <span className="text-[11px] font-medium" style={{ color: world.textMuted }}>
                            Ended • Past event archive
                          </span>
                        ) : regInfo ? (
                          <>
                            <span className="text-[11px] font-semibold sm:text-xs" style={{ color: world.textMuted }}>
                              {regInfo.badge}
                            </span>
                            <Link
                              to={`/events/${regInfo.eventId}`}
                              className="inline-flex min-h-9 items-center rounded-lg px-3.5 text-xs font-bold sm:text-sm"
                              style={{ backgroundColor: world.accent, color: world.accentText }}
                            >
                              {regInfo.label}
                            </Link>
                          </>
                        ) : (
                          <span className="text-[11px] font-medium" style={{ color: world.textMuted }}>
                            Open walk-in / venue desk
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : regEvents.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {regEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  themePrimary={edition.theme.primary}
                  themePrimaryText={check.primaryText}
                  themeAccent={world.accent}
                  themeAccentText={world.accentText}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2 rounded-2xl border p-5" style={{ backgroundColor: world.cardBg, borderColor: world.cardBorder }}>
              <p className="text-base font-bold" style={{ color: world.textPrimary }}>
                Theme and activities not decided yet
              </p>
              <p className="text-sm" style={{ color: world.textMuted }}>
                Updates will appear here once organisers announce the {edition.year} theme, lineup and schedule.
              </p>
              {edition.status === 'published' ? (
                <Link
                  to={`/fests/${edition.festSlug}/${edition.year - 1}`}
                  className="inline-flex pt-1 text-sm font-semibold hover:underline"
                  style={{ color: world.accent }}
                >
                  View {edition.festName} {edition.year - 1} in Archive
                </Link>
              ) : null}
            </div>
          )}
        </section>
      ) : activeTab === 'guests' && detail ? (
        <section className="grid gap-4 sm:grid-cols-3">
          {detail.guests.map((speaker) => (
            <div
              key={speaker.id}
              className="overflow-hidden rounded-2xl border"
              style={{ backgroundColor: world.cardBg, borderColor: world.cardBorder }}
            >
              <div className="aspect-square w-full overflow-hidden bg-black/40">
                <img
                  src={speaker.image}
                  alt={speaker.name}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="p-4">
                <h3
                  className="text-lg font-bold"
                  style={{ color: world.textPrimary, fontFamily: world.serifTitle ? 'Georgia, serif' : undefined }}
                >
                  {speaker.name}
                </h3>
                <ul className="mt-1.5 space-y-1 text-sm" style={{ color: world.textMuted }}>
                  {speaker.roles.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </section>
      ) : activeTab === 'merch' && detail?.merch ? (
        <div
          className="space-y-4 rounded-2xl border p-5"
          style={{ backgroundColor: world.cardBg, borderColor: world.cardBorder }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                className="text-2xl font-bold"
                style={{ color: world.textPrimary, fontFamily: world.serifTitle ? 'Georgia, serif' : undefined }}
              >
                {detail.merch.title}
              </h2>
              <p className="text-base" style={{ color: world.textMuted }}>
                Rs. {detail.merch.priceInr} • {detail.merch.note}
              </p>
            </div>
            {detail.merch.frontImage && detail.merch.backImage ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMerchSide('front')}
                  className="min-h-11 rounded-full border px-4 text-sm font-bold"
                  style={worldPillStyle(merchSide === 'front')}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setMerchSide('back')}
                  className="min-h-11 rounded-full border px-4 text-sm font-bold"
                  style={worldPillStyle(merchSide === 'back')}
                >
                  Back
                </button>
              </div>
            ) : null}
          </div>
          {detail.merch.frontImage ? (
            <div
              className="overflow-hidden rounded-2xl border bg-black/60 p-2 sm:p-4"
              style={{ borderColor: world.cardBorder }}
            >
              <img
                src={merchSide === 'front' ? detail.merch.frontImage : (detail.merch.backImage ?? detail.merch.frontImage)}
                alt={`${detail.merch.title} ${merchSide}`}
                className="mx-auto max-h-96 w-full object-contain"
              />
            </div>
          ) : null}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: world.cardBorder, color: world.textMuted }}>
                  <th className="py-2 pr-3 font-semibold">Size</th>
                  <th className="py-2 pr-3 font-semibold">Chest (in)</th>
                  <th className="py-2 pr-3 font-semibold">Length (in)</th>
                  <th className="py-2 font-semibold">Shoulder (in)</th>
                </tr>
              </thead>
              <tbody>
                {detail.merch.sizes.map((row) => (
                  <tr key={row.size} className="border-b" style={{ borderColor: world.cardBorder }}>
                    <td className="py-2 pr-3 font-bold" style={{ color: world.accent }}>
                      {row.size}
                    </td>
                    <td className="py-2 pr-3">{row.chestIn}</td>
                    <td className="py-2 pr-3">{row.lengthIn}</td>
                    <td className="py-2">{row.shoulderIn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'team' && detail ? (
        <section className="space-y-4">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
            {['All', ...detail.teamWings].map((wing) => (
              <button
                key={wing}
                type="button"
                onClick={() => setWingFilter(wing)}
                className="min-h-8 shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold"
                style={worldPillStyle(wingFilter === wing)}
              >
                {wing}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {filteredTeam.map((member) => (
              <div
                key={`${member.department}-${member.name}`}
                className="flex items-center gap-2.5 rounded-xl border p-2.5"
                style={{ backgroundColor: world.cardBg, borderColor: world.cardBorder }}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold"
                  style={{
                    backgroundColor: member.isLead ? world.accent : '#312725',
                    color: member.isLead ? world.accentText : world.textPrimary,
                  }}
                >
                  {member.initials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold" style={{ color: world.textPrimary }}>
                    {member.name}
                  </p>
                  <p className="text-xs" style={{ color: world.textMuted }}>
                    {member.role} • {member.department}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : activeTab === 'gallery' && detail ? (
        <section className="grid gap-3 sm:grid-cols-2">
          {detail.gallery.map((photo, idx) => (
            <div
              key={photo}
              className="overflow-hidden rounded-2xl border"
              style={{ borderColor: world.cardBorder }}
            >
              <img
                src={photo}
                alt={`${edition.festName} moment ${idx + 1}`}
                loading="lazy"
                className="h-56 w-full object-cover"
              />
            </div>
          ))}
        </section>
      ) : activeTab === 'notices' ? (
        <section className="space-y-3">
          {editionPosts.length > 0 ? (
            editionPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                themePrimary={world.accent}
                themePrimaryText={world.accentText}
              />
            ))
          ) : (
            <div className="rounded-2xl border p-5" style={{ backgroundColor: world.cardBg, borderColor: world.cardBorder }}>
              <p className="text-base" style={{ color: world.textMuted }}>
                No notices yet.
              </p>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {detail && detail.showcasePhotos.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {detail.showcasePhotos.map((img, idx) => (
                <div
                  key={img}
                  className="overflow-hidden rounded-2xl border"
                  style={{ borderColor: world.cardBorder }}
                >
                  <img src={img} alt={`${edition.festName} showcase ${idx + 1}`} className="h-44 w-full object-cover" />
                </div>
              ))}
            </div>
          ) : null}

          <div
            className="space-y-3 rounded-2xl border p-5"
            style={{ backgroundColor: world.cardBg, borderColor: world.cardBorder }}
          >
            <h2
              className="text-xl font-bold"
              style={{ color: world.textPrimary, fontFamily: world.serifTitle ? 'Georgia, serif' : undefined }}
            >
              About {edition.festName} {edition.year}
            </h2>
            <p className="text-base leading-relaxed" style={{ color: world.textMuted }}>
              {detail?.aboutText ?? edition.tagline}
            </p>
            {detail ? (
              <div className="space-y-1 text-sm" style={{ color: world.textPrimary }}>
                <p><strong>Organised by:</strong> {detail.organisedBy}</p>
                <p><strong>Venue:</strong> {detail.venueAddress}</p>
              </div>
            ) : null}
            {detail && detail.teamWings.length > 0 ? (
              <div className="pt-2">
                <p className="mb-2 text-sm font-bold" style={{ color: world.accent }}>
                  Organising wings
                </p>
                <div className="flex flex-wrap gap-2">
                  {detail.teamWings.map((wing) => (
                    <span
                      key={wing}
                      className="rounded-full border px-3 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: world.pillIdleBg,
                        borderColor: world.pillIdleBorder,
                        color: world.pillIdleText,
                      }}
                    >
                      {wing}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            {detail && detail.socials.length > 0 ? (
              <div className="flex flex-wrap gap-3 pt-2">
                {detail.socials.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-xl border px-4 text-sm font-bold"
                    style={{
                      backgroundColor: world.accent,
                      color: world.accentText,
                      borderColor: world.accent,
                    }}
                  >
                    <span>{s.label}</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}

export function ArchivePage() {
  const { editions, events } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  usePageEntrance(rootRef, []);
  const archived = editions
    .filter((ed) => ed.status === 'archived')
    .sort((a, b) => b.startsOn.localeCompare(a.startsOn));
  const archivedStandalone = events
    .filter(
      (ev) =>
        ev.editionId === null &&
        ev.kind === 'event' &&
        !ev.membersOnly &&
        ev.status !== 'draft' &&
        new Date(ev.endsAt).getTime() < nowMs,
    )
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <div ref={rootRef} className="space-y-5">
      <Link
        data-anim="header"
        to="/events"
        className="font-ui inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to events
      </Link>
      <div data-anim="header">
        <PageHeader title="Archive" subtitle="Past fest editions and flagship events, kept read-only as references." />
      </div>

      {archived.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="font-ui text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Past fests
          </h2>
          <div data-anim="stagger" className="grid gap-3">
            {archived.map((ed) => {
              const world = getFestWorldPalette(ed.festSlug, ed.year, ed.theme.primary, ed.theme.accent);
              return (
                <Link
                  key={ed.id}
                  to={`/fests/${ed.festSlug}/${ed.year}`}
                  className={`card-interactive relative block overflow-hidden shadow-sm ${
                    world.isComicTheme ? 'world-comic-card world-comic-halftone rounded-2xl' : 'rounded-2xl border'
                  }`}
                  style={{
                    borderColor: world.isComicTheme ? undefined : world.heroFrameColor,
                    backgroundColor: world.surfaceBg,
                    color: world.textPrimary,
                  }}
                >
                  {world.heroImage ? (
                    <img
                      src={world.heroImage}
                      alt=""
                      className="world-candle-breath absolute inset-0 h-full w-full object-cover object-center"
                    />
                  ) : null}
                  <div className="relative p-4" style={{ background: world.heroOverlay }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className={`inline-block px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                            world.isComicTheme
                              ? 'font-comic-sub -skew-x-6 rounded-sm border border-[#170b08]'
                              : 'font-ui rounded-full'
                          }`}
                          style={{ backgroundColor: world.accent, color: world.accentText }}
                        >
                          {ed.themeName} • Ended
                        </span>
                        {ed.logoUrl ? (
                          <img
                            src={ed.logoUrl}
                            alt={`${ed.festName} ${ed.year}`}
                            className="mt-2.5 h-11 w-auto max-w-[200px] object-contain"
                          />
                        ) : world.isComicTheme ? (
                          <h3 className="world-comic-title mt-2 flex flex-nowrap items-center gap-1 whitespace-nowrap text-3xl uppercase italic leading-none">
                            <span>DEQUIN</span>
                            <span
                              className="font-comic-sub inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#170b08] text-xs font-black not-italic"
                              style={{
                                backgroundColor: world.accent,
                                color: world.accentText,
                                textShadow: 'none',
                              }}
                            >
                              {String(ed.year).slice(-2)}
                            </span>
                            <span>X</span>
                          </h3>
                        ) : (
                          <h3 className="font-editorial mt-2 text-2xl font-extrabold">
                            {ed.festName} {ed.year}
                          </h3>
                        )}
                      </div>
                      <Badge tone="slate">Past edition</Badge>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed sm:text-sm" style={{ color: world.textMuted }}>
                      {ed.tagline}
                    </p>
                    <p className="font-ui mt-2 text-xs font-semibold" style={{ color: world.accent }}>
                      {ed.startsOn} to {ed.endsOn} • View archive
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {archivedStandalone.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="font-ui text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Past standalone events
          </h2>
          <div data-anim="stagger" className="grid gap-3">
            {archivedStandalone.map((ev) => (
              <Link
                key={ev.id}
                to={`/events/${ev.id}`}
                className="card-interactive relative block overflow-hidden rounded-2xl border shadow-sm"
                style={{
                  borderColor: 'rgba(232, 189, 102, 0.55)',
                  backgroundColor: '#201105',
                  color: '#f8f0df',
                }}
              >
                <div className="world-cinema-strip" aria-hidden="true" />
                <div className="relative overflow-hidden">
                  <img
                    src="/themes/cine-sanskriti-cinema.webp"
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div
                    className="relative p-4"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(24,12,4,0.28) 0%, rgba(28,14,5,0.72) 58%, rgba(20,10,3,0.94) 100%)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className="font-ui inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                          style={{ backgroundColor: '#e8bd66', color: '#241608' }}
                        >
                          {ev.hostName} • Ended
                        </span>
                        <h3 className="font-cinema mt-2 text-2xl font-bold tracking-wide">
                          {ev.title}
                        </h3>
                      </div>
                      <Badge tone="slate">Past event</Badge>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#ecdcc0] sm:text-sm">
                      {ev.description}
                    </p>
                    <p className="font-ui mt-2 text-xs font-semibold text-[#e8bd66]">
                      {ev.venue} • View archive
                    </p>
                  </div>
                </div>
                <div className="world-cinema-strip" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {archived.length === 0 && archivedStandalone.length === 0 ? (
        <Card>
          <p className="text-base text-slate-600 dark:text-slate-400">No archived editions yet.</p>
        </Card>
      ) : null}
    </div>
  );
}
