import { useState } from 'react';
import { BarChart3, Bookmark, CalendarClock, CheckCheck, ChevronLeft, ChevronRight, Download, ExternalLink, Eye, FileText, Flag, Lock, MessageSquare, Pin, Send, Share2, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../app/useApp';
import { getHostAccent } from '../lib/categoryColors';
import { formatIstTimestamp } from '../lib/dates';
import { triggerHaptic } from '../lib/haptics';
import { extractNoticeLinks, parseRichText } from '../lib/linkify';
import type { Post } from '../lib/types';
import { ImageLightbox } from './ImageLightbox';
import { Badge, Card } from './ui/Primitives';

function RichBody({ text }: { text: string }) {
  const segments = parseRichText(text);
  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') return <span key={idx}>{seg.value}</span>;
        if (seg.type === 'url') {
          return (
            <a
              key={idx}
              href={seg.href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all font-semibold text-[#1b4d3e] underline decoration-[#1b4d3e]/40 underline-offset-2 hover:opacity-80 dark:text-[#78be9f] dark:decoration-[#78be9f]/50"
            >
              {seg.host}
            </a>
          );
        }
        return (
          <a
            key={idx}
            href={seg.href}
            className="font-semibold text-[#1b4d3e] underline decoration-[#1b4d3e]/40 underline-offset-2 hover:opacity-80 dark:text-[#78be9f] dark:decoration-[#78be9f]/50"
          >
            {seg.value}
          </a>
        );
      })}
    </>
  );
}

export function PostCard({
  post,
  compact = false,
  themePrimary,
  themePrimaryText,
}: {
  post: Post;
  compact?: boolean;
  themePrimary?: string;
  themePrimaryText?: string;
}) {
  const {
    showToast,
    submitReport,
    currentUser,
    role,
    managedClubIds,
    replies,
    addReply,
    deleteReply,
    readReceipts,
    markPostRead,
    votePoll,
    isBookmarked,
    toggleBookmark,
  } = useApp();
  const saved = isBookmarked('post', post.id);
  const navigate = useNavigate();
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [readsOpen, setReadsOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [renderNow] = useState(() => Date.now());
  const isDeleted = Boolean(post.deletedAt);
  const isScheduled = Boolean(
    post.scheduledFor && !post.publishedAt && new Date(post.scheduledFor).getTime() > renderNow,
  );
  const imageItems =
    post.attachments && post.attachments.some((a) => a.kind === 'image')
      ? post.attachments.filter((a) => a.kind === 'image')
      : post.imageUrl
        ? [{ id: 'legacy-img', kind: 'image' as const, url: post.imageUrl, name: post.imageName ?? post.title, isPrivate: post.imageIsPrivate }]
        : [];
  const pdfItems = (post.attachments ?? []).filter((a) => a.kind === 'pdf');
  const activeImg = imageItems[Math.min(carouselIdx, Math.max(0, imageItems.length - 1))];

  const postReplies = replies.filter((r) => r.postId === post.id);
  const postReads = readReceipts
    .filter((r) => r.postId === post.id)
    .sort((a, b) => b.readAt.localeCompare(a.readAt));
  const myReadReceipt = currentUser
    ? postReads.find((r) => r.userId === currentUser.id)
    : undefined;
  const canSeeReadRoster =
    role === 'admin' || (post.clubId !== null && managedClubIds.includes(post.clubId));
  const hostAccent = getHostAccent(post.hostName);
  const quickLinks = extractNoticeLinks(post.body);

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/clubs/${post.hostSlug}`;
    const text = `${post.title} — ${post.hostName}\n${shareUrl}`;
    if (navigator.share) {
      void navigator.share({ title: post.title, text, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => showToast('Notice link copied to share.'));
    } else {
      showToast('Share link ready.');
    }
  };

  const handleMarkRead = () => {
    if (!currentUser) {
      navigate('/onboarding');
      return;
    }
    triggerHaptic('success');
    markPostRead(post.id);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/onboarding');
      return;
    }
    if (!replyText.trim()) return;
    addReply(post.id, replyText);
    setReplyText('');
  };

  return (
    <div
      style={
        themePrimary && !isDeleted
          ? { borderColor: `color-mix(in srgb, ${themePrimary} 35%, transparent)` }
          : undefined
      }
      className={themePrimary && !isDeleted ? 'rounded-2xl border' : ''}
    >
      <Card
        className={`relative overflow-hidden pl-5 ${
          isDeleted
            ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900 dark:bg-rose-950/30'
            : themePrimary
              ? 'border-transparent shadow-none'
              : ''
        }`}
      >
        {!isDeleted && !themePrimary ? (
          <span
            className={`absolute inset-y-0 left-0 w-1 ${hostAccent.stripClass}`}
            aria-hidden="true"
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            {!isDeleted && currentUser && !myReadReceipt ? (
              <span
                aria-label="Unread notice"
                className="h-2 w-2 shrink-0 rounded-full bg-[#b84a27] dark:bg-[#e07b55]"
              />
            ) : null}
            <Link
              to={`/clubs/${post.hostSlug}`}
              className={`font-ui inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold hover:opacity-85 ${hostAccent.badgeClass}`}
            >
              {post.hostName}
            </Link>
            <span>{formatIstTimestamp(post.createdAt)}</span>
            {post.updatedAt ? <span className="italic">(edited)</span> : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {isScheduled && post.scheduledFor ? (
              <Badge tone="ochre">
                <CalendarClock className="h-3 w-3" aria-hidden="true" />
                Scheduled {formatIstTimestamp(post.scheduledFor)}
              </Badge>
            ) : null}
            {post.isPinned ? (
              <Badge tone="terracotta">
                <Pin className="h-3 w-3" aria-hidden="true" />
                Pinned
              </Badge>
            ) : null}
            {post.subClub ? <Badge tone="neutral">{post.subClub}</Badge> : null}
            {post.audience === 'members' ? (
              themePrimary ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium"
                  style={{
                    backgroundColor: themePrimary,
                    color: themePrimaryText ?? '#ffffff',
                  }}
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Members only
                </span>
              ) : (
                <Badge tone="blue">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Members only
                </Badge>
              )
            ) : null}
            {isDeleted ? <Badge tone="red">Deleted</Badge> : null}
          </div>
        </div>

        <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-900 dark:text-slate-50">{post.title}</h3>
        <p className={`mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${compact ? 'line-clamp-3' : ''}`}>
          <RichBody text={post.body} />
        </p>

        {!isDeleted && quickLinks.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {quickLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-ui inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#215e5d]/30 bg-[#d9ebe9]/70 px-3 text-[11px] font-semibold text-[#143d3c] hover:opacity-90 dark:border-[#5ea8a5]/35 dark:bg-[#152e2d] dark:text-[#b2e0dd]"
              >
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                {link.label}
              </a>
            ))}
          </div>
        ) : null}

        {imageItems.length > 0 && activeImg ? (
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={`Open image ${carouselIdx + 1} of ${imageItems.length}`}
                className="block w-full cursor-zoom-in"
              >
                <img
                  src={activeImg.url}
                  alt={activeImg.name || post.title}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] max-h-[420px] w-full object-contain"
                />
              </button>
              {imageItems.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => setCarouselIdx((i) => (i - 1 + imageItems.length) % imageItems.length)}
                    className="absolute left-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/80"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setCarouselIdx((i) => (i + 1) % imageItems.length)}
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/80"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono-tech absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {carouselIdx + 1}/{imageItems.length}
                  </span>
                  <div className="flex items-center justify-center gap-1.5 border-t border-slate-200/80 bg-white/90 py-1.5 dark:border-slate-800 dark:bg-slate-900/90">
                    {imageItems.map((img, i) => (
                      <button
                        key={img.id}
                        type="button"
                        aria-label={`View photo ${i + 1}`}
                        onClick={() => setCarouselIdx(i)}
                        className={`h-2 rounded-full transition-all ${
                          i === carouselIdx
                            ? 'w-5 bg-[#1b4d3e] dark:bg-[#52997c]'
                            : 'w-2 bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
            {post.imageIsPrivate ? (
              <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <span className="truncate">{activeImg.name ?? 'Private attachment'}</span>
                <Badge tone="slate">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Private
                </Badge>
              </div>
            ) : null}
          </div>
        ) : null}

        {pdfItems.length > 0 ? (
          <div className="mt-2.5 space-y-1.5">
            {pdfItems.map((pdf) => (
              <a
                key={pdf.id}
                href={pdf.url}
                download={pdf.name}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-[#7a2238]/30 bg-[#f1dce2]/40 px-3 py-2 text-xs font-semibold text-[#5e1528] hover:opacity-90 dark:border-[#c9617a]/35 dark:bg-[#3b1923]/40 dark:text-[#ebb2c0]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{pdf.name}</span>
                  {pdf.sizeBytes ? (
                    <span className="font-mono-tech shrink-0 text-[10px] opacity-80">
                      {Math.max(1, Math.round(pdf.sizeBytes / 1024))} KB
                    </span>
                  ) : null}
                </span>
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        ) : null}

        {imageItems.length > 0 && activeImg && lightboxOpen ? (
          <ImageLightbox
            src={activeImg.url}
            alt={activeImg.name || post.title}
            images={imageItems.map((img) => ({ url: img.url, alt: img.name || post.title }))}
            initialIndex={carouselIdx}
            onClose={() => setLightboxOpen(false)}
          />
        ) : null}

        {/* Interactive quick poll / RSVP */}
        {post.poll && post.poll.question && post.poll.options.length >= 2 ? (() => {
          const poll = post.poll;
          const voteValues = Object.values(poll.votes);
          const totalVotes = voteValues.length;
          const myChoice = currentUser ? poll.votes[currentUser.id] : undefined;
          return (
            <div className="mt-3 space-y-2 rounded-xl border border-[#215e5d]/25 bg-[#d9ebe9]/30 p-3 dark:border-[#5ea8a5]/30 dark:bg-[#173332]/40">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#143d3c] dark:text-[#b2e0dd]">
                <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                {poll.question}
              </p>
              <div className="space-y-1.5">
                {poll.options.map((opt, idx) => {
                  const count = voteValues.filter((v) => v === idx).length;
                  const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  const selected = myChoice === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          navigate('/onboarding');
                          return;
                        }
                        votePoll(post.id, idx);
                      }}
                      className={`relative flex min-h-9 w-full items-center justify-between overflow-hidden rounded-lg border px-3 py-1.5 text-left text-xs font-semibold transition-colors ${
                        selected
                          ? 'border-[#1b4d3e] text-[#143d30] dark:border-[#52997c] dark:text-[#f5f2eb]'
                          : 'border-slate-300/80 bg-white/80 text-slate-800 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                          selected
                            ? 'bg-[#1b4d3e]/20 dark:bg-[#52997c]/30'
                            : 'bg-slate-200/70 dark:bg-slate-800/70'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <span className="relative truncate">{opt}</span>
                      <span className="font-mono-tech relative ml-2 shrink-0 text-[11px] opacity-80">
                        {totalVotes > 0 ? `${pct}% (${count})` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
              </p>
            </div>
          );
        })() : null}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-1.5">
            {!isDeleted ? (
              myReadReceipt ? (
                <span
                  title={`Read ${formatIstTimestamp(myReadReceipt.readAt)}`}
                  className="font-ui inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Read
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleMarkRead}
                  className="font-ui inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-emerald-700/30 bg-emerald-50/80 px-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-700/50 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-900/50"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark read
                </button>
              )
            ) : null}
            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {post.authorName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            {canSeeReadRoster && !isDeleted ? (
              <button
                type="button"
                onClick={() => setReadsOpen((prev) => !prev)}
                aria-label={`Read by ${postReads.length}`}
                className="font-ui inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{postReads.length}</span>
              </button>
            ) : null}

            {!isDeleted ? (
              <button
                type="button"
                onClick={() => setRepliesOpen((prev) => !prev)}
                aria-label={`Replies (${postReplies.length})`}
                className="font-ui inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{postReplies.length > 0 ? postReplies.length : ''}</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => toggleBookmark('post', post.id)}
              aria-label={saved ? 'Remove bookmark' : 'Save notice'}
              aria-pressed={saved}
              className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 ${
                saved ? 'text-[#b07414] dark:text-[#e2b04b]' : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <Bookmark
                className="h-3.5 w-3.5"
                fill={saved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share notice"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {currentUser && !isDeleted ? (
              <button
                type="button"
                onClick={() => submitReport('post', post.id, post.title, 'Flagged from feed')}
                aria-label="Report notice"
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Latest reply preview when drawer is collapsed */}
        {!repliesOpen && !isDeleted && postReplies.length > 0 ? (
          <button
            type="button"
            onClick={() => setRepliesOpen(true)}
            className="mt-2 flex w-full items-center gap-2 rounded-xl bg-slate-100/80 px-2.5 py-1.5 text-left text-xs text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span className="shrink-0 font-bold text-slate-800 dark:text-slate-100">
              {postReplies[postReplies.length - 1].authorName}:
            </span>
            <span className="min-w-0 truncate">{postReplies[postReplies.length - 1].body}</span>
          </button>
        ) : null}

        {/* Read receipts roster — smooth accordion, visible strictly to coordinators/organisers/admins */}
        {canSeeReadRoster && !isDeleted ? (
          <div className="accordion-shell" data-open={readsOpen}>
            <div className="accordion-inner">
              <div className="mt-2.5 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/60">
                <p className="font-bold text-slate-800 dark:text-slate-100">
                  Read confirmations ({postReads.length})
                </p>
                {postReads.length > 0 ? (
                  <ul className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {postReads.map((receipt) => (
                      <li
                        key={`${receipt.postId}-${receipt.userId}`}
                        className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {receipt.userName}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatIstTimestamp(receipt.readAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500 dark:text-slate-400">No one has marked this notice as read yet.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Threaded replies — smooth accordion with official role badges */}
        {!isDeleted ? (
          <div className="accordion-shell" data-open={repliesOpen}>
            <div className="accordion-inner">
              <div className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                {postReplies.length > 0 ? (
                  <div className="space-y-2">
                    {postReplies.map((reply) => {
                      const canDelete = role === 'admin' || currentUser?.id === reply.authorId;
                      const isOfficial = Boolean(reply.authorRole && reply.authorRole !== 'student');
                      return (
                        <div
                          key={reply.id}
                          className={`rounded-lg border px-2.5 py-2 text-xs ${
                            isOfficial
                              ? 'border-[#1b4d3e]/35 bg-[#dfece5]/40 dark:border-[#52997c]/40 dark:bg-[#19332a]/50'
                              : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {reply.authorName}
                              </span>
                              {isOfficial && reply.authorRole ? (
                                <Badge tone={reply.authorRole === 'admin' ? 'terracotta' : 'green'}>
                                  {reply.authorRole.charAt(0).toUpperCase() + reply.authorRole.slice(1)}
                                </Badge>
                              ) : null}
                              <span className="text-[11px] text-slate-500">
                                {formatIstTimestamp(reply.createdAt)}
                              </span>
                            </div>
                            {canDelete ? (
                              <button
                                type="button"
                                onClick={() => deleteReply(reply.id)}
                                aria-label="Delete reply"
                                className="rounded p-1 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                          <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                            <RichBody text={reply.body} />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No replies yet. Ask a question or drop an update here.
                  </p>
                )}

                <form onSubmit={handleSendReply} className="flex items-center gap-1.5 pt-0.5">
                  <input
                    type="text"
                    maxLength={800}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={currentUser ? 'Write a reply…' : 'Complete onboarding to reply…'}
                    aria-label="Write a reply"
                    className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="submit"
                    aria-label="Send reply"
                    className="btn-forest inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white disabled:opacity-50"
                    disabled={Boolean(currentUser) && !replyText.trim()}
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
