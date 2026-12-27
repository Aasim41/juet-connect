import { useRef, useState } from 'react';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/store';
import { EventCard } from '../../components/EventCard';
import { PostCard } from '../../components/PostCard';
import { ListStateGuard, StatusBadge } from '../../components/ui/Primitives';
import { usePageEntrance } from '../../lib/animations';
import { formatCountdownLabel } from '../../lib/dates';

export function HomePage() {
  const { editions, events, posts, registrations, memberships, managedClubIds, currentUser, role } =
    useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  usePageEntrance(rootRef, [currentUser?.id]);

  const featuredEdition =
    editions
      .filter((ed) => ed.status === 'published')
      .sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0] ?? null;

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

  const myRegisteredItems = currentUser
    ? registrations
        .filter((r) => r.userId === currentUser.id && r.status !== 'cancelled')
        .map((r) => {
          const event = events.find((e) => e.id === r.eventId);
          if (!event) return null;
          const ed = event.editionId ? editions.find((x) => x.id === event.editionId) : null;
          if (ed?.status === 'archived') return null;
          return { reg: r, event };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    : [];

  const visiblePosts = posts.filter((post) => {
    if (!post.clubId) return false;
    if (post.deletedAt && role !== 'admin') return false;
    if (mutedClubIds.has(post.clubId)) return false;
    if (post.audience === 'members') {
      if (role === 'admin') return true;
      if (managedClubIds.includes(post.clubId)) return true;
      return myClubIds.has(post.clubId);
    }
    return true;
  });

  const firstName = currentUser?.fullName?.split(' ')[0] ?? null;

  return (
    <div ref={rootRef} className="space-y-6">
      {/* Full-bleed hero with real JUET campus photo, diffused ambient wash & layered glass fest spotlight */}
      <section data-anim="hero" className="hero-full-bleed text-white">
        <img
          src="/tachyon/about-1.jpeg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div className="hero-ambient-scrim relative px-4 pb-6 pt-8 sm:px-6 sm:pb-8 sm:pt-10">
          <div className="space-y-2">
            <span className="glass-chip type-overline inline-flex items-center gap-2 rounded-full px-3 py-1 text-amber-100">
              JUET Guna • Campus Hub
            </span>
            <h1 className="type-display text-white">
              {firstName ? `Hi, ${firstName}` : 'JUET Connect'}
            </h1>
            <p className="type-body-sm max-w-md text-stone-200">
              Fests, clubs, wings and verified campus notices — organised in one place.
            </p>
          </div>

          {featuredEdition ? (
            <Link
              to={`/fests/${featuredEdition.festSlug}/${featuredEdition.year}`}
              className="glass-panel-hero mt-6 block rounded-2xl p-4 transition-transform duration-200 active:scale-[0.99] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="type-overline rounded-full bg-amber-100 px-2.5 py-1 text-stone-900">
                    {featuredEdition.themeName}
                  </span>
                  <span className="font-mono-tech glass-chip rounded-full px-2.5 py-1 text-[11px] font-semibold text-white">
                    {formatCountdownLabel(featuredEdition.startsOn, nowMs)}
                  </span>
                </div>
                <CalendarDays className="h-4 w-4 text-amber-100/90" aria-hidden="true" />
              </div>

              <h2 className="type-title mt-3 text-white sm:text-2xl">
                {featuredEdition.festName} {featuredEdition.year}
              </h2>
              <p className="type-body-sm mt-1 text-stone-200">{featuredEdition.tagline}</p>

              <div className="font-ui mt-4 inline-flex items-center gap-2 text-sm font-bold text-amber-100">
                <span>View details</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </div>
            </Link>
          ) : null}
        </div>
      </section>

      {/* Visual hierarchy: Overline section bar + 8pt spacing cadence */}
      {currentUser && myRegisteredItems.length > 0 ? (
        <section aria-labelledby="registered-heading" className="space-y-4" data-anim="card">
          <div className="flex items-end justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
            <div className="space-y-1">
              <p className="type-overline text-blue-700 dark:text-blue-300">Your schedule</p>
              <h2 id="registered-heading" className="type-title text-slate-900 dark:text-slate-50">
                Registered events
              </h2>
            </div>
            <Link
              to="/me/registrations"
              className="font-ui text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
            >
              See all
            </Link>
          </div>
          <div data-anim="stagger" className="grid gap-4 sm:grid-cols-2">
            {myRegisteredItems.slice(0, 4).map(({ reg, event }) => (
              <div key={reg.id} className="space-y-2">
                <EventCard event={event} />
                <div className="flex justify-end px-1">
                  <StatusBadge status={reg.status} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Latest club & wing notices */}
      <section aria-labelledby="posts-heading" className="space-y-4" data-anim="card">
        <div className="flex items-end justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
          <div className="space-y-1">
            <p className="type-overline text-blue-700 dark:text-blue-300">Clubs & wings</p>
            <h2 id="posts-heading" className="type-title text-slate-900 dark:text-slate-50">
              Latest notices
            </h2>
          </div>
          <Link
            to="/clubs"
            className="font-ui text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
          >
            All clubs
          </Link>
        </div>

        <ListStateGuard
          state="ready"
          isEmpty={visiblePosts.length === 0}
          emptyTitle="No notices yet"
          emptyBody="Join a club or wing to receive its updates here."
          emptyAction={
            <Link
              to="/clubs"
              className="font-ui inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white"
            >
              Explore clubs
            </Link>
          }
        >
          <div data-anim="stagger" className="space-y-4">
            {visiblePosts.map((post) => (
              <PostCard key={post.id} post={post} compact />
            ))}
          </div>
        </ListStateGuard>
      </section>
    </div>
  );
}
