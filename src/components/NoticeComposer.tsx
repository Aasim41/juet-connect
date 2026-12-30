import { useRef, useState } from 'react';
import { BarChart3, ImagePlus, Lock, Pin, Plus, X } from 'lucide-react';
import { compressImageToWebp } from '../lib/image';
import { Button } from './ui/Primitives';
import type { PostAudience, PostPoll } from '../lib/types';

export interface NoticeDraft {
  title: string;
  body: string;
  audience: PostAudience;
  subClub?: string;
  imageUrl: string | null;
  imageName: string | null;
  isPinned?: boolean;
  poll?: PostPoll | null;
}

const NOTICE_TEMPLATES: Array<{ label: string; title: string; body: string }> = [
  {
    label: 'Meeting',
    title: 'Team meeting scheduled',
    body: 'Date: \nTime: \nVenue: \nAgenda: \n\nPlease tap Mark read once noted.',
  },
  {
    label: 'Venue change',
    title: 'Venue update',
    body: 'Event: \nNew venue: \nTime: \nNote: ',
  },
  {
    label: 'Recruitment',
    title: 'Call for volunteers / interviews',
    body: 'Open roles: \nDate & venue: \nForm link: \nContact: ',
  },
  {
    label: 'Results',
    title: 'Results announced',
    body: 'Congratulations to everyone who participated.\nSelected list / link: \nNext steps: ',
  },
];

export function NoticeComposer({
  heading,
  audienceLabelMembers,
  subClubs,
  draft,
  onChange,
  onSubmit,
  submitLabel,
  onCancelEdit,
}: {
  heading: string;
  audienceLabelMembers: string;
  subClubs?: string[];
  draft: NoticeDraft;
  onChange: (next: NoticeDraft) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
  onCancelEdit?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pollOpen, setPollOpen] = useState(Boolean(draft.poll));

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageToWebp(file);
      onChange({
        ...draft,
        imageUrl: compressed.dataUrl,
        imageName: compressed.name,
      });
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not attach image.');
    } finally {
      setCompressing(false);
    }
  };

  return (
    <form className="space-y-3" onSubmit={onSubmit}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{heading}</h2>
        {onCancelEdit ? (
          <Button variant="ghost" onClick={onCancelEdit}>
            Cancel edit
          </Button>
        ) : null}
      </div>

      {!onCancelEdit ? (
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Templates:
          </span>
          {NOTICE_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() => onChange({ ...draft, title: tpl.title, body: tpl.body })}
              className="font-ui min-h-7 shrink-0 rounded-full border border-[#215e5d]/30 bg-[#d9ebe9]/70 px-2.5 text-[11px] font-semibold text-[#143d3c] hover:opacity-90 dark:border-[#5ea8a5]/35 dark:bg-[#173332] dark:text-[#b2e0dd]"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      ) : null}

      <div className="space-y-1">
        <input
          type="text"
          required
          maxLength={100}
          value={draft.title}
          onChange={(e) => onChange({ ...draft, title: e.target.value })}
          placeholder="Short title (max 100 chars)"
          className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
        />
        <p className="text-right font-mono-tech text-[11px] text-slate-400">
          {draft.title.length}/100
        </p>
      </div>

      <div className="space-y-1">
        <textarea
          required
          rows={4}
          maxLength={3000}
          value={draft.body}
          onChange={(e) => onChange({ ...draft, body: e.target.value })}
          placeholder="Write your notice… (links, emails & phone numbers become clickable automatically)"
          className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
        />
        <p className="text-right font-mono-tech text-[11px] text-slate-400">
          {draft.body.length}/3000
        </p>
      </div>

      {/* Image attachment preview */}
      {draft.imageUrl ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
          <img
            src={draft.imageUrl}
            alt="Notice attachment preview"
            className="max-h-60 w-full object-cover"
          />
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900/95">
            <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
              {draft.audience === 'members' ? <Lock className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
              <span className="truncate">{draft.imageName ?? 'Attached image'}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                onChange({ ...draft, imageUrl: null, imageName: null });
                if (fileInputRef.current) fileInputRef.current.value = '';
              }}
              aria-label="Remove attached image"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={draft.audience}
          onChange={(e) => onChange({ ...draft, audience: e.target.value as PostAudience })}
          aria-label="Notice audience"
          className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="public">Everyone (public)</option>
          <option value="members">{audienceLabelMembers}</option>
        </select>

        {subClubs && subClubs.length > 0 ? (
          <select
            value={draft.subClub ?? ''}
            onChange={(e) => onChange({ ...draft, subClub: e.target.value })}
            aria-label="Sub-club"
            className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Whole wing</option>
            {subClubs.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        ) : null}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          id={`notice-image-${heading.replace(/\s+/g, '-').toLowerCase()}`}
        />
        <Button
          variant="secondary"
          disabled={compressing}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-10 px-3 text-sm"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {compressing ? 'Compressing…' : draft.imageUrl ? 'Replace photo' : 'Attach photo'}
        </Button>
      </div>

      {imageError ? (
        <p role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-400">
          {imageError}
        </p>
      ) : null}

      {/* Pin & Quick poll controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/50">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={Boolean(draft.isPinned)}
            onChange={(e) => onChange({ ...draft, isPinned: e.target.checked })}
            className="h-4 w-4"
          />
          <Pin className="h-3.5 w-3.5 text-[#b84a27] dark:text-[#e07b55]" aria-hidden="true" />
          Pin to top
        </label>
        <button
          type="button"
          onClick={() => {
            if (pollOpen) {
              setPollOpen(false);
              onChange({ ...draft, poll: null });
            } else {
              setPollOpen(true);
              onChange({
                ...draft,
                poll: { question: '', options: ['Yes', 'No'], votes: {} },
              });
            }
          }}
          className="font-ui inline-flex items-center gap-1 rounded-full bg-[#d9ebe9] px-2.5 py-1 text-[11px] font-semibold text-[#154241] dark:bg-[#173332] dark:text-[#a8dcd9]"
        >
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          {pollOpen ? 'Remove poll' : 'Add poll / RSVP'}
        </button>
      </div>

      {pollOpen && draft.poll ? (
        <div className="space-y-2 rounded-xl border border-[#215e5d]/30 bg-[#d9ebe9]/30 p-3 dark:border-[#5ea8a5]/30 dark:bg-[#173332]/40">
          <input
            type="text"
            value={draft.poll.question}
            onChange={(e) =>
              onChange({
                ...draft,
                poll: draft.poll ? { ...draft.poll, question: e.target.value } : null,
              })
            }
            placeholder="Poll question (e.g. Coming to Saturday meetup?)"
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <div className="space-y-1.5">
            {draft.poll.options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    if (!draft.poll) return;
                    const nextOpts = draft.poll.options.map((o, i) => (i === idx ? e.target.value : o));
                    onChange({ ...draft, poll: { ...draft.poll, options: nextOpts } });
                  }}
                  placeholder={`Option ${idx + 1}`}
                  className="min-h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                {(draft.poll?.options.length ?? 0) > 2 ? (
                  <button
                    type="button"
                    aria-label="Remove poll option"
                    onClick={() => {
                      if (!draft.poll) return;
                      onChange({
                        ...draft,
                        poll: {
                          ...draft.poll,
                          options: draft.poll.options.filter((_, i) => i !== idx),
                        },
                      });
                    }}
                    className="rounded-lg p-1.5 text-slate-500 hover:text-rose-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          {draft.poll.options.length < 4 ? (
            <button
              type="button"
              onClick={() => {
                if (!draft.poll) return;
                onChange({
                  ...draft,
                  poll: { ...draft.poll, options: [...draft.poll.options, ''] },
                });
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#154241] dark:text-[#a8dcd9]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add option
            </button>
          ) : null}
        </div>
      ) : null}

      {draft.audience === 'members' ? (
        <p className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {draft.imageUrl
            ? `Internal only — text and photo are visible and notified strictly to approved ${audienceLabelMembers.toLowerCase()}.`
            : `Internal only — visible and notified strictly to approved ${audienceLabelMembers.toLowerCase()}.`}
        </p>
      ) : null}

      <Button type="submit" className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
