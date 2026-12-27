import { useRef, useState } from 'react';
import { ImagePlus, Lock, X } from 'lucide-react';
import { compressImageToWebp } from '../lib/image';
import { Button } from './ui/Primitives';
import type { PostAudience } from '../lib/types';

export interface NoticeDraft {
  title: string;
  body: string;
  audience: PostAudience;
  subClub?: string;
  imageUrl: string | null;
  imageName: string | null;
}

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

      <input
        type="text"
        required
        maxLength={100}
        value={draft.title}
        onChange={(e) => onChange({ ...draft, title: e.target.value })}
        placeholder="Short title (max 100 chars)"
        className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
      />

      <textarea
        required
        rows={4}
        maxLength={3000}
        value={draft.body}
        onChange={(e) => onChange({ ...draft, body: e.target.value })}
        placeholder="Write your notice…"
        className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base dark:border-slate-700 dark:bg-slate-900"
      />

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
