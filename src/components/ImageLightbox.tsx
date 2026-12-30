import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export function ImageLightbox({
  src,
  alt,
  images,
  initialIndex = 0,
  onClose,
}: {
  src: string;
  alt: string;
  images?: Array<{ url: string; alt?: string }>;
  initialIndex?: number;
  onClose: () => void;
}) {
  const gallery = images && images.length > 0 ? images : [{ url: src, alt }];
  const [index, setIndex] = useState(
    Math.min(Math.max(0, initialIndex), Math.max(0, gallery.length - 1)),
  );
  const current = gallery[index] ?? { url: src, alt };
  const hasMultiple = gallery.length > 1;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (hasMultiple && e.key === 'ArrowRight') {
        setIndex((i) => (i + 1) % gallery.length);
      }
      if (hasMultiple && e.key === 'ArrowLeft') {
        setIndex((i) => (i - 1 + gallery.length) % gallery.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gallery.length, hasMultiple, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt ?? alt}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image preview"
        className="safe-top absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>

      {hasMultiple ? (
        <span className="font-mono-tech safe-top absolute left-4 top-6 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
          {index + 1} / {gallery.length}
        </span>
      ) : null}

      {hasMultiple ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => (i - 1 + gallery.length) % gallery.length);
          }}
          aria-label="Previous image"
          className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}

      <img
        src={current.url}
        alt={current.alt ?? alt}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
      />

      {hasMultiple ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => (i + 1) % gallery.length);
          }}
          aria-label="Next image"
          className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
