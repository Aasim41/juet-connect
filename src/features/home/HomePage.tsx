import { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/store';
import { EventCard } from '../../components/EventCard';
import { PostCard } from '../../components/PostCard';
import { ListStateGuard, PageHeader, StatusBadge } from '../../components/ui/Primitives';
import { usePageEntrance } from '../../lib/animations';
import { formatCountdownLabel } from '../../lib/dates';
import { evaluateFestTheme } from '../../lib/theme';

export function HomePage() {
  const { editions, events, posts, registrations, memberships, currentUser, role, listViewState, setListViewState } =
    useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  usePageEntrance(rootRef, [currentUser?.id]);

  const featuredEdition =
    editions
      .filter((ed) => ed.status === 'published')
      .sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0] ?? null;
  const themeCheck = featuredEdition ? evaluateFestTheme(featuredEdition.theme) : null;

  const myClubIds = new Set(
    currentUser
      ? memberships.filter((m) => m.userId === currentUser.id && m.status === 'approved').map((m) => m.clubId)
      : [],
  );
  const mutedClubIds = new Set(
    currentUser
      ? memberships.filter((m) => m.userId === currentUser.id && m.muted).map((m) => m.clubId)
      : [],
  );
  const myEditionIds = new Set(
    currentUser
      ? registrations
          .filter(
            (r) =>
              r.userId === currentUser.id &&
              (r.status === 'confirmed' || r.status === 'under_review'),
          )
          .map((r) => events.find((e) => e.id === r.eventId)?.editionId)
          .filter((id): id is string => Boolean(id))
      : [],
  );

  const myRegisteredItems = currentUser
    ? registrations
        .filter((r) => r.userId === currentUser.id && r.status !== 'cancelled')
        .map((r) => {
          const event = events.find((e) => e.id === r.eventId);
          if (!event) return null;
          // Exclude events belonging to past/archived editions on the Home upcoming list
          const ed = event.editionId ? editions.find((x) => x.id === event.editionId) : null;
          if (ed?.status === 'archived') return null;
          return { reg: r, event };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    : [];

  const visiblePosts = posts.filter((post) => {
    if (post.deletedAt && role !== 'admin') return false;
    if (post.clubId && mutedClubIds.has(post.clubId)) return false;
    if (post.audience === 'members') {
      if (role === 'admin') return true;
      if (post.clubId && myClubIds.has(post.clubId)) return true;
      if (post.editionId && myEditionIds.has(post.editionId)) return true;
      return false;
    }
    return true;
  });

  return (
    <div ref={rootRef} className="space-y-4">
      <div data-anim="header">
        <PageHeader
          title={currentUser ? `Hi, ${currentUser.fullName.split(' ')[0]}` : 'Welcome to JUET Connect'}
          subtitle="Fests, clubs and campus notices in one place."
        />
      </div>

      {/* Current live fest banner — opens its dedicated themed page */}
      {featuredEdition && themeCheck ? (
        <Link
          data-anim="hero"
          to={`/fests/${featuredEdition.festSlug}/${featuredEdition.year}`}
          className="card-interactive relative block overflow-hidden rounded-2xl border shadow-sm"
          style={{
            backgroundColor: featuredEdition.theme.primary,
            borderColor: featuredEdition.theme.accent,
            color: themeCheck.primaryText,
          }}
        >
          <img
            src={
              featuredEdition.festSlug === 'dequinox' && featuredEdition.year === 2027
                ? '/themes/dequinox-2027-velvet.webp'
                : '/themes/tachyon-2027-blueprint.webp'
            }
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="relative p-4 sm:p-5"
            style={{
              background:
                'linear-gradient(180deg, rgba(25,6,11,0.28) 0%, rgba(25,6,11,0.66) 56%, rgba(20,5,9,0.94) 100%)',
            }}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="font-ui inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: featuredEdition.theme.accent, color: themeCheck.accentText }}
                >
                  {featuredEdition.themeName} • Live
                </span>
                <span className="font-mono-tech rounded-full border border-white/25 bg-black/30 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {formatCountdownLabel(featuredEdition.startsOn, nowMs)}
                </span>
              </div>
              {featuredEdition.logoUrl ? (
                <>
                  <img
                    src={featuredEdition.logoUrl}
                    alt=""
                    className="mt-2.5 h-12 w-auto max-w-[220px] object-contain"
                  />
                  <h2 className="sr-only">
                    {featuredEdition.festName} {featuredEdition.year}
                  </h2>
                </>
              ) : (
                <h2 className="font-editorial mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {featuredEdition.festName} {featuredEdition.year}
                </h2>
              )}
            </div>
            <p className="mt-1.5 text-sm opacity-90">{featuredEdition.tagline}</p>
            <div
              className="font-ui mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-bold"
              style={{ color: featuredEdition.theme.accent }}
            >
              <span>Enter {featuredEdition.festName}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </div>
          </div>
        </Link>
      ) : null}

      {/* Registered events only */}
      {currentUser && myRegisteredItems.length > 0 ? (
        <section aria-labelledby="registered-heading" className="space-y-2.5" data-anim="card">
          <div className="flex items-center justify-between">
            <h2 id="registered-heading" className="font-ui text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Your registered events
            </h2>
            <Link
              to="/me/registrations"
              className="font-ui text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              See all
            </Link>
          </div>
          <div data-anim="stagger" className="grid gap-2.5 sm:grid-cols-2">
            {myRegisteredItems.slice(0, 4).map(({ reg, event }) => (
              <div key={reg.id} className="space-y-1">
                <EventCard event={event} />
                <div className="flex justify-end px-1">
                  <StatusBadge status={reg.status} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Latest notices */}
      <section aria-labelledby="posts-heading" className="space-y-2.5" data-anim="card">
        <h2 id="posts-heading" className="font-ui text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Latest notices
        </h2>
        <ListStateGuard
          state={listViewState}
          isEmpty={visiblePosts.length === 0}
          emptyTitle="No notices yet"
          emptyBody="Join a club or open a fest to see updates here."
          onRetry={() => setListViewState('ready')}
          emptyAction={
            <Link
              to="/clubs"
              className="inline-flex min-h-10 items-center rounded-xl bg-blue-700 px-3.5 text-sm font-semibold text-white"
            >
              Explore clubs
            </Link>
          }
        >
          <div data-anim="stagger" className="space-y-2.5">
            {visiblePosts.map((post) => (
              <PostCard key={post.id} post={post} compact />
            ))}
          </div>
        </ListStateGuard>
      </section>
    </div>
  );
}
