import { useRef, useState } from 'react';
import { BarChart3, CalendarClock, FileText, ImagePlus, Lock, Pin, Plus, X } from 'lucide-react';
import { compressImageToWebp } from '../lib/image';
import { Button } from './ui/Primitives';
import type { PostAttachment, PostAudience, PostPoll } from '../lib/types';

export interface NoticeDraft {
  title: string;
  body: string;
  audience: PostAudience;
  subClub?: string;
  imageUrl: string | null;
  imageName: string | null;
  attachments?: PostAttachment[];
  scheduledFor?: string;
  isPinned?: boolean;
  poll?: PostPoll | null;
}

const MAX_IMAGES = 4;
const MAX_PDF_BYTES = 2 * 1024 * 1024; // 2 MB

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
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [pollOpen, setPollOpen] = useState(Boolean(draft.poll));
  const [scheduleOpen, setScheduleOpen] = useState(Boolean(draft.scheduledFor));

  const currentAttachments = draft.attachments ?? [];
  const imageAttachments = currentAttachments.filter((a) => a.kind === 'image');
  const pdfAttachments = currentAttachments.filter((a) => a.kind === 'pdf');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setImageError(null);
    const remaining = MAX_IMAGES - imageAttachments.length;
    if (remaining <= 0) {
      setImageError(`You can attach up to ${MAX_IMAGES} photos per notice.`);
      e.target.value = '';
      return;
    }
    setCompressing(true);
    try {
      const added: PostAttachment[] = [];
      for (const file of files.slice(0, remaining)) {
        const compressed = await compressImageToWebp(file);
        added.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'image',
          url: compressed.dataUrl,
          name: compressed.name,
        });
      }
      const nextAttachments = [...currentAttachments, ...added];
      const firstImg = nextAttachments.find((a) => a.kind === 'image');
      onChange({
        ...draft,
        attachments: nextAttachments,
        imageUrl: firstImg?.url ?? null,
        imageName: firstImg?.name ?? null,
      });
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Could not attach image.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handlePdfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setImageError('Only PDF files (.pdf) are supported for circulars.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setImageError('PDF circular must be 2 MB or smaller.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const pdfAtt: PostAttachment = {
        id: `pdf-${Date.now()}`,
        kind: 'pdf',
        url: reader.result,
        name: file.name,
        sizeBytes: file.size,
      };
      const withoutOldPdf = currentAttachments.filter((a) => a.kind !== 'pdf');
      onChange({
        ...draft,
        attachments: [...withoutOldPdf, pdfAtt],
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const removeAttachment = (id: string) => {
    const nextAttachments = currentAttachments.filter((a) => a.id !== id);
    const firstImg = nextAttachments.find((a) => a.kind === 'image');
    onChange({
      ...draft,
      attachments: nextAttachments,
      imageUrl: firstImg?.url ?? null,
      imageName: firstImg?.name ?? null,
    });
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

      {/* Multi-image & PDF attachments preview */}
      {imageAttachments.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {imageAttachments.map((img) => (
            <div
              key={img.id}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              <img
                src={img.url}
                alt={img.name}
                className="aspect-[4/3] w-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeAttachment(img.id)}
                aria-label={`Remove ${img.name}`}
                className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white hover:bg-rose-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : draft.imageUrl ? (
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

      {pdfAttachments.map((pdf) => (
        <div
          key={pdf.id}
          className="flex items-center justify-between gap-2 rounded-xl border border-[#7a2238]/30 bg-[#f1dce2]/40 px-3 py-2 text-xs dark:border-[#c9617a]/35 dark:bg-[#3b1923]/40"
        >
          <span className="flex min-w-0 items-center gap-2 font-semibold text-[#5e1528] dark:text-[#ebb2c0]">
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{pdf.name}</span>
            {pdf.sizeBytes ? (
              <span className="shrink-0 font-mono-tech text-[10px] opacity-80">
                {Math.max(1, Math.round(pdf.sizeBytes / 1024))} KB
              </span>
            ) : null}
          </span>
          <button
            type="button"
            onClick={() => removeAttachment(pdf.id)}
            aria-label="Remove attached PDF"
            className="rounded-lg p-1 text-slate-600 hover:text-rose-700 dark:text-slate-300"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}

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
          multiple
          onChange={handleFileChange}
          className="sr-only"
          id={`notice-image-${heading.replace(/\s+/g, '-').toLowerCase()}`}
        />
        <Button
          variant="secondary"
          disabled={compressing || imageAttachments.length >= MAX_IMAGES}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-10 px-3 text-sm"
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          {compressing
            ? 'Compressing…'
            : `Photos (${imageAttachments.length}/${MAX_IMAGES})`}
        </Button>

        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handlePdfChange}
          className="sr-only"
          id={`notice-pdf-${heading.replace(/\s+/g, '-').toLowerCase()}`}
        />
        <Button
          variant="secondary"
          onClick={() => pdfInputRef.current?.click()}
          className="min-h-10 px-3 text-sm"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          {pdfAttachments.length > 0 ? 'Replace PDF' : 'Attach PDF'}
        </Button>
      </div>

      {imageError ? (
        <p role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-400">
          {imageError}
        </p>
      ) : null}

      {/* Pin, Schedule & Quick poll controls */}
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
        <div className="flex flex-wrap items-center gap-1.5">
          {!onCancelEdit ? (
            <button
              type="button"
              onClick={() => {
                if (scheduleOpen) {
                  setScheduleOpen(false);
                  onChange({ ...draft, scheduledFor: '' });
                } else {
                  setScheduleOpen(true);
                }
              }}
              className={`font-ui inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                scheduleOpen
                  ? 'bg-[#c2841f] text-white'
                  : 'bg-[#f5e8cc] text-[#6d4506] dark:bg-[#3b2c12] dark:text-[#f2cf84]'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
              {scheduleOpen ? 'Cancel schedule' : 'Schedule'}
            </button>
          ) : null}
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
      </div>

      {scheduleOpen && !onCancelEdit ? (
        <label className="block space-y-1 rounded-xl border border-[#c2841f]/35 bg-[#f5e8cc]/40 p-3 dark:border-[#e2b04b]/35 dark:bg-[#3b2c12]/40">
          <span className="flex items-center gap-1.5 text-xs font-bold text-[#6d4506] dark:text-[#f2cf84]">
            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
            Publish time (IST)
          </span>
          <input
            type="datetime-local"
            value={draft.scheduledFor ?? ''}
            onChange={(e) => onChange({ ...draft, scheduledFor: e.target.value })}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <span className="block text-[11px] text-[#6d4506]/85 dark:text-[#f2cf84]/85">
            Hidden from students until this IST time; appears in Manage immediately.
          </span>
        </label>
      ) : null}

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
