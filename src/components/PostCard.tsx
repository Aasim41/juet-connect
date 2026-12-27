import { useState } from 'react';
import { Flag, Lock, MessageSquare, Send, Share2, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../app/store';
import { formatRelativeTime } from '../lib/dates';
import type { Post } from '../lib/types';
import { Badge, Card } from './ui/Primitives';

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
  const { showToast, submitReport, currentUser, role, replies, addReply, deleteReply } = useApp();
  const navigate = useNavigate();
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const isDeleted = Boolean(post.deletedAt);

  const postReplies = replies.filter((r) => r.postId === post.id);

  const handleShare = () => {
    const shareUrl = `${window.location.origin}${post.clubId ? `/clubs/${post.hostSlug}` : `/fests/${post.hostSlug}`}`;
    const text = `${post.title} — ${post.hostName}\n${shareUrl}`;
    if (navigator.share) {
      void navigator.share({ title: post.title, text, url: shareUrl }).catch(() => {});
    } else if (navigator.clipboard) {
      void navigator.clipboard.writeText(text).then(() => showToast('Notice link copied to share.'));
    } else {
      showToast('Share link ready.');
    }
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
        className={
          isDeleted
            ? 'border-rose-300 bg-rose-50/40 dark:border-rose-900 dark:bg-rose-950/30'
            : themePrimary
              ? 'border-transparent shadow-none'
              : ''
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <Link
              to={post.clubId ? `/clubs/${post.hostSlug}` : `/fests/${post.hostSlug}`}
              className="font-semibold text-slate-900 hover:underline dark:text-slate-100"
            >
              {post.hostName}
            </Link>
            <span>•</span>
            <span>{formatRelativeTime(post.createdAt)}</span>
            {post.updatedAt ? <span className="italic">(edited)</span> : null}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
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
                  {post.clubId ? 'Members only' : 'Registrants only'}
                </span>
              ) : (
                <Badge tone="blue">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {post.clubId ? 'Members only' : 'Registrants only'}
                </Badge>
              )
            ) : null}
            {isDeleted ? <Badge tone="red">Deleted</Badge> : null}
          </div>
        </div>

        <h3 className="mt-1.5 text-base font-bold leading-snug text-slate-900 dark:text-slate-50">{post.title}</h3>
        <p className={`mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300 ${compact ? 'line-clamp-3' : ''}`}>
          {post.body}
        </p>

        {post.imageUrl ? (
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
            <img
              src={post.imageUrl}
              alt={post.title}
              className="max-h-[420px] w-full object-contain"
            />
            {post.imageIsPrivate ? (
              <div className="flex items-center justify-between border-t border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <span>{post.imageName ?? 'Private attachment'}</span>
                <Badge tone="slate">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Private
                </Badge>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400">By {post.authorName}</span>
          <div className="flex items-center gap-1">
            {!isDeleted ? (
              <button
                type="button"
                onClick={() => setRepliesOpen((prev) => !prev)}
                className="font-ui inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Reply{postReplies.length > 0 ? ` (${postReplies.length})` : ''}
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleShare}
              className="font-ui inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share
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

        {/* Threaded replies — replaces scattered WhatsApp Q&A */}
        {repliesOpen && !isDeleted ? (
          <div className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
            {postReplies.length > 0 ? (
              <div className="space-y-2">
                {postReplies.map((reply) => {
                  const canDelete = role === 'admin' || currentUser?.id === reply.authorId;
                  return (
                    <div
                      key={reply.id}
                      className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {reply.authorName}
                          </span>
                          {reply.authorRole && reply.authorRole !== 'student' ? (
                            <Badge tone="green">{reply.authorRole}</Badge>
                          ) : null}
                          <span className="text-[11px] text-slate-500">
                            {formatRelativeTime(reply.createdAt)}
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
                      <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
                        {reply.body}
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
                placeholder={currentUser ? 'Write a reply…' : 'Sign in to reply…'}
                aria-label="Write a reply"
                className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                aria-label="Send reply"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                disabled={Boolean(currentUser) && !replyText.trim()}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
