import { useRef, useState } from 'react';
import { Archive, ArrowRight, CalendarDays, CheckCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { ClubLogo } from '../../components/EntityLogo';
import { EventCard } from '../../components/EventCard';
import { PostCard } from '../../components/PostCard';
import { ListStateGuard, StatusBadge } from '../../components/ui/Primitives';
import { usePageEntrance } from '../../lib/animations';
import { formatCountdownLabel } from '../../lib/dates';

export function HomePage() {
  const {
    editions,
    events,
    clubs,
    posts,
    registrations,
    memberships,
    managedClubIds,
    readReceipts,
    currentUser,
    role,
    isHydrating,
    joinClub,
    markAllPostsRead,
  } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [nowMs] = useState(() => Date.now());
  const [noticeFilter, setNoticeFilter] = useState<'all' | 'pinned' | 'mine' | 'polls'>('all');
  const [suggestCategory, setSuggestCategory] = useState<string>('All');
  usePageEntrance(rootRef, [currentUser?.id]);

  const featuredEdition =
    editions
      .filter((ed) => ed.status === 'published')
      .sort((a, b) => a.startsOn.localeCompare(b.startsOn))[0] ?? null;

  const archivedCount = editions.filter((ed) => ed.status === 'archived').length;

  const myClubIds = new Set(
    currentUser
      ? memberships.filter((m) => m.userId === currentUser.id && m.status === 'approved').map((m) => m.clubId)
      : [],
  );
  const mutedClubIds = new Set(
    currentUser
      ? memberships
          .filter(
            (m) =>
              m.userId === currentUser.id && (m.muted || m.alertLevel === 'muted'),
          )
          .map((m) => m.clubId)
      : [],
  );
  const pinnedOnlyClubIds = new Set(
    currentUser
      ? memberships
          .filter((m) => m.userId === currentUser.id && m.alertLevel === 'pinned_only')
          .map((m) => m.clubId)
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

  const myReadPostIds = new Set(
    currentUser ? readReceipts.filter((r) => r.userId === currentUser.id).map((r) => r.postId) : [],
  );

  const allAccessiblePosts = posts.filter((post) => {
    if (!post.clubId) return false;
    if (post.deletedAt && role !== 'admin') return false;
    if (
      post.scheduledFor &&
      !post.publishedAt &&
      new Date(post.scheduledFor).getTime() > nowMs &&
      role !== 'admin' &&
      !managedClubIds.includes(post.clubId)
    ) {
      return false;
    }
    if (mutedClubIds.has(post.clubId)) return false;
    if (pinnedOnlyClubIds.has(post.clubId) && !post.isPinned) return false;
    if (post.audience === 'members') {
      if (role === 'admin') return true;
      if (managedClubIds.includes(post.clubId)) return true;
      if (!myClubIds.has(post.clubId)) return false;
    }
    return true;
  });

  const unreadByClubId = new Map<string, number>();
  for (const p of allAccessiblePosts) {
    if (!p.deletedAt && p.clubId && !myReadPostIds.has(p.id)) {
      unreadByClubId.set(p.clubId, (unreadByClubId.get(p.clubId) ?? 0) + 1);
    }
  }

  const filterCounts = {
    all: allAccessiblePosts.filter((p) => !p.deletedAt && !myReadPostIds.has(p.id)).length,
    pinned: allAccessiblePosts.filter((p) => !p.deletedAt && p.isPinned && !myReadPostIds.has(p.id)).length,
    mine: allAccessiblePosts.filter((p) => !p.deletedAt && p.clubId && myClubIds.has(p.clubId) && !myReadPostIds.has(p.id)).length,
    polls: allAccessiblePosts.filter((p) => !p.deletedAt && p.poll && !myReadPostIds.has(p.id)).length,
  };

  const visiblePosts = allAccessiblePosts
    .filter((post) => {
      if (noticeFilter === 'pinned' && !post.isPinned) return false;
      if (noticeFilter === 'mine' && (!post.clubId || !myClubIds.has(post.clubId))) return false;
      if (noticeFilter === 'polls' && !post.poll) return false;
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) || b.createdAt.localeCompare(a.createdAt));

  const visibleUnreadIds = currentUser
    ? visiblePosts.filter((p) => !p.deletedAt && !myReadPostIds.has(p.id)).map((p) => p.id)
    : [];

  const myClubsList = clubs.filter((c) => c.isActive && myClubIds.has(c.id));

  const unjoinedClubs = clubs.filter((c) => c.isActive && !myClubIds.has(c.id));
  const suggestCategories = ['All', ...Array.from(new Set(unjoinedClubs.map((c) => c.category)))];
  const suggestedClubs = unjoinedClubs
    .filter((c) => suggestCategory === 'All' || c.category === suggestCategory)
    .slice(0, 6);

  const firstName = currentUser?.fullName?.split(' ')[0] ?? null;

  return (
    <div ref={rootRef} className="space-y-6">
      {/* Full-bleed hero with rich forest/ochre/terracotta ambient wash & layered glass fest spotlight */}
      <section data-anim="hero" className="hero-full-bleed text-white">
        <img
          src="/tachyon/about-1.jpeg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div className="hero-ambient-scrim relative px-4 pb-6 pt-8 sm:px-6 sm:pb-8 sm:pt-10">
          <div className="space-y-2">
            <span className="glass-chip type-overline inline-flex items-center gap-2 rounded-full px-3 py-1 text-[#f7dca4]">
              <span className="h-2 w-1 rounded-xs bg-[#e2b04b]" aria-hidden="true" />
              JUET Guna • Campus Hub
            </span>
            <h1 className="type-display text-white">
              {firstName ? `Hi, ${firstName}` : 'JUET Connect'}
            </h1>
            <p className="type-body-sm max-w-md text-[#ece5d8]">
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
                  <span className="type-overline rounded-full bg-[#f5d590] px-2.5 py-1 text-[#2c1c05]">
                    {featuredEdition.themeName}
                  </span>
                  <span className="font-mono-tech rounded-full border border-[#f2b59d]/40 bg-[#b84a27]/45 px-2.5 py-1 text-[11px] font-semibold text-[#ffe8de]">
                    {formatCountdownLabel(featuredEdition.startsOn, nowMs)}
                  </span>
                </div>
                <CalendarDays className="h-4 w-4 text-[#f5d590]" aria-hidden="true" />
              </div>

              <h2 className="type-title mt-3 text-white sm:text-2xl">
                {featuredEdition.festName} {featuredEdition.year}
              </h2>
              <p className="type-body-sm mt-1 text-[#ede6da]">{featuredEdition.tagline}</p>

              <div className="font-ui mt-4 inline-flex items-center gap-2 rounded-full bg-[#f5d590]/20 px-3.5 py-1.5 text-sm font-bold text-[#fae4b3]">
                <span>View details</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </div>
            </Link>
          ) : null}
        </div>
      </section>

      {/* Bold solid flat multi-color quick discovery strip on 8pt grid */}
      <section aria-label="Explore campus" data-anim="stagger" className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <Link
          to="/events"
          className="card-interactive group relative overflow-hidden rounded-2xl border-2 border-[#b84a27] bg-[#b84a27] p-3 text-white shadow-sm dark:border-[#e07b55] dark:bg-[#8c3419] sm:p-4"
        >
          <CalendarDays className="h-5 w-5 text-[#fde4d8]" aria-hidden="true" />
          <p className="font-ui mt-2 text-sm font-bold leading-tight">Events</p>
          <p className="type-caption mt-0.5 text-[#fde4d8]">{editions.filter((e) => e.status === 'published').length} fests</p>
        </Link>

        <Link
          to="/clubs"
          className="card-interactive group relative overflow-hidden rounded-2xl border-2 border-[#215e5d] bg-[#215e5d] p-3 text-white shadow-sm dark:border-[#5ea8a5] dark:bg-[#194746] sm:p-4"
        >
          <Users className="h-5 w-5 text-[#d4ecea]" aria-hidden="true" />
          <p className="font-ui mt-2 text-sm font-bold leading-tight">Clubs</p>
          <p className="type-caption mt-0.5 text-[#d4ecea]">{clubs.length} bodies</p>
        </Link>

        <Link
          to="/archive"
          className="card-interactive group relative overflow-hidden rounded-2xl border-2 border-[#643159] bg-[#643159] p-3 text-white shadow-sm dark:border-[#bd79ae] dark:bg-[#4d2344] sm:p-4"
        >
          <Archive className="h-5 w-5 text-[#efd9ea]" aria-hidden="true" />
          <p className="font-ui mt-2 text-sm font-bold leading-tight">Archive</p>
          <p className="type-caption mt-0.5 text-[#efd9ea]">{archivedCount} past</p>
        </Link>
      </section>

      {/* Horizontal quick-jump strip of user's joined clubs with unread dots */}
      {myClubsList.length > 0 ? (
        <section aria-label="Your clubs" className="space-y-2" data-anim="card">
          <div className="flex items-center justify-between">
            <p className="type-overline text-[#1b4d3e] dark:text-[#78be9f]">Your clubs</p>
            <Link to="/clubs" className="font-ui text-xs font-semibold text-[#1b4d3e] hover:underline dark:text-[#78be9f]">
              Manage
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {myClubsList.map((club) => {
              const unread = unreadByClubId.get(club.id) ?? 0;
              return (
                <Link
                  key={club.id}
                  to={`/clubs/${club.slug}`}
                  className="group flex w-16 shrink-0 flex-col items-center gap-1.5 text-center"
                >
                  <span className="relative rounded-2xl p-0.5 transition-transform group-hover:scale-105 group-active:scale-95">
                    <ClubLogo
                      slug={club.slug}
                      name={club.name}
                      logoText={club.logoText}
                      logoColor={club.logoColor}
                      logoUrl={club.logoUrl}
                      size={52}
                    />
                    {unread > 0 ? (
                      <span
                        aria-label={`${unread} unread`}
                        className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border-2 border-[#f7f3ea] bg-[#b84a27] px-1 text-[9px] font-bold text-white dark:border-[#14110f]"
                      >
                        {unread}
                      </span>
                    ) : null}
                  </span>
                  <span className="line-clamp-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {club.name.replace(/^CSI\s+|^JYC\s+/i, '')}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Registered events */}
      {currentUser && myRegisteredItems.length > 0 ? (
        <section aria-labelledby="registered-heading" className="space-y-4" data-anim="card">
          <div className="flex items-end justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
            <div className="flex items-center gap-2.5">
              <span className="h-7 w-1 rounded-full bg-[#b84a27] dark:bg-[#e07b55]" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="type-overline text-[#9e3c1d] dark:text-[#e89575]">Your schedule</p>
                <h2 id="registered-heading" className="type-title text-slate-900 dark:text-slate-50">
                  Registered events
                </h2>
              </div>
            </div>
            <Link
              to="/me/registrations"
              className="font-ui rounded-full bg-[#f6e1d9] px-3 py-1 text-xs font-semibold text-[#842f15] hover:opacity-90 dark:bg-[#3d2118] dark:text-[#f2b59d]"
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
      <section aria-labelledby="posts-heading" className="space-y-3" data-anim="card">
        <div className="flex items-end justify-between border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <span className="h-7 w-1 rounded-full bg-[#1b4d3e] dark:bg-[#52997c]" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="type-overline text-[#1b4d3e] dark:text-[#78be9f]">Clubs & wings</p>
              <h2 id="posts-heading" className="type-title text-slate-900 dark:text-slate-50">
                Latest notices
              </h2>
            </div>
          </div>
          <Link
            to="/clubs"
            className="font-ui rounded-full bg-[#dfece5] px-3 py-1 text-xs font-semibold text-[#143d30] hover:opacity-90 dark:bg-[#19332a] dark:text-[#b4decb]"
          >
            All clubs
          </Link>
        </div>

        {/* Notice quick filters with unread counts + Mark all read */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'pinned', label: 'Pinned' },
                { id: 'mine', label: 'My clubs' },
                { id: 'polls', label: 'Polls' },
              ] as const
            ).map((item) => {
              const unreadCount = currentUser ? filterCounts[item.id] : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setNoticeFilter(item.id)}
                  className={`font-ui inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    noticeFilter === item.id
                      ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                      : 'glass-surface border text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {unreadCount > 0 ? (
                    <span
                      className={`font-mono-tech inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                        noticeFilter === item.id
                          ? 'bg-white/25 text-white'
                          : 'bg-[#b84a27] text-white'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {visibleUnreadIds.length > 0 ? (
            <button
              type="button"
              onClick={() => markAllPostsRead(visibleUnreadIds)}
              className="font-ui inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-[#dfece5] px-3 text-[11px] font-semibold text-[#143d30] hover:opacity-90 dark:bg-[#19332a] dark:text-[#b4decb]"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </button>
          ) : null}
        </div>

        <ListStateGuard
          state={isHydrating && visiblePosts.length === 0 ? 'loading' : 'ready'}
          isEmpty={visiblePosts.length === 0}
          emptyTitle={noticeFilter === 'all' ? 'No notices yet' : `No ${noticeFilter} notices`}
          emptyBody={
            suggestedClubs.length > 0
              ? 'Filter by interest and join clubs below to receive their updates and polls here.'
              : 'Club announcements and polls will appear here as soon as they are posted.'
          }
          emptyAction={
            <div className="space-y-3">
              {unjoinedClubs.length > 0 && currentUser ? (
                <>
                  <div className="no-scrollbar flex flex-wrap justify-center gap-1">
                    {suggestCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSuggestCategory(cat)}
                        className={`font-ui min-h-7 rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                          suggestCategory === cat
                            ? 'bg-[#1b4d3e] text-white dark:bg-[#3f8468]'
                            : 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {suggestedClubs.map((club) => (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => joinClub(club.id)}
                        className="font-ui min-h-9 rounded-full border border-[#215e5d]/30 bg-[#d9ebe9] px-3 text-xs font-semibold text-[#143d3c] hover:opacity-90 dark:border-[#5ea8a5]/35 dark:bg-[#173332] dark:text-[#b2e0dd]"
                      >
                        + {club.name}
                      </button>
                    ))}
                  </div>
                </>
              ) : null}
              <Link
                to="/clubs"
                className="btn-forest font-ui inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-white"
              >
                Explore clubs
              </Link>
            </div>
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
