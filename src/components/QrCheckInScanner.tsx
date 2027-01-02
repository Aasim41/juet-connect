import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, QrCode, Search, X } from 'lucide-react';
import { triggerHaptic } from '../lib/haptics';
import type { Registration } from '../lib/types';
import { Badge, Button, Card } from './ui/Primitives';

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

export function QrCheckInScanner({
  registrations,
  onCheckIn,
}: {
  registrations: Registration[];
  onCheckIn: (registrationId: string) => void;
}) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastMatch, setLastMatch] = useState<{ label: string; alreadyChecked: boolean } | null>(null);
  const [query, setQuery] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const cooldownRef = useRef<string>('');

  const checkedInCount = registrations.filter((r) => Boolean(r.checkedInAt)).length;
  const totalCount = registrations.length;
  const pct = totalCount > 0 ? Math.round((checkedInCount / totalCount) * 100) : 0;

  const handleDecodedValue = useCallback(
    (raw: string) => {
      const value = raw.trim();
      if (!value || value === cooldownRef.current) return;
      cooldownRef.current = value;
      window.setTimeout(() => {
        if (cooldownRef.current === value) cooldownRef.current = '';
      }, 2500);

      // Ticket QR payloads may be plain registration ID, enrolment number, or JSON { registrationId / id / enrolmentNo }
      let needle = value;
      if (value.startsWith('{')) {
        try {
          const parsed = JSON.parse(value) as { registrationId?: string; id?: string; enrolmentNo?: string };
          needle = parsed.registrationId ?? parsed.id ?? parsed.enrolmentNo ?? value;
        } catch {
          needle = value;
        }
      } else if (value.includes('/events/')) {
        needle = value.split('/').pop() ?? value;
      }

      const lower = needle.toLowerCase();
      const matched = registrations.find(
        (r) =>
          r.id.toLowerCase() === lower ||
          (r.enrolmentNo && r.enrolmentNo.toLowerCase() === lower) ||
          r.email.toLowerCase() === lower ||
          value.toLowerCase().includes(r.id.toLowerCase()),
      );

      if (!matched) {
        triggerHaptic('medium');
        setLastMatch({ label: `No attendee matched "${needle.slice(0, 28)}"`, alreadyChecked: false });
        return;
      }

      if (matched.checkedInAt) {
        triggerHaptic('light');
        setLastMatch({ label: `${matched.userName} is already checked in`, alreadyChecked: true });
        return;
      }

      triggerHaptic('success');
      onCheckIn(matched.id);
      setLastMatch({ label: `Checked in ${matched.userName}`, alreadyChecked: false });
    },
    [onCheckIn, registrations],
  );

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    setLastMatch(null);
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera unavailable on this browser. Use instant search below.');
      return;
    }
    if (!Detector) {
      setCameraError('Live QR scanning requires Chrome / Android WebView. Use instant search below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);

      window.setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        void video.play();
        const detector = new Detector({ formats: ['qr_code'] });

        const tick = () => {
          if (!streamRef.current || !videoRef.current) return;
          if (videoRef.current.readyState >= 2) {
            void detector
              .detect(videoRef.current)
              .then((codes) => {
                const raw = codes[0]?.rawValue;
                if (raw) handleDecodedValue(raw);
              })
              .catch(() => {
                // Ignore transient frame errors
              });
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }, 60);
    } catch {
      setCameraError('Camera permission denied. Allow camera access or use instant search below.');
    }
  };

  const trimmed = query.trim().toLowerCase();
  const quickResults = trimmed
    ? registrations.filter(
        (r) =>
          r.userName.toLowerCase().includes(trimmed) ||
          (r.enrolmentNo?.toLowerCase().includes(trimmed) ?? false) ||
          r.id.toLowerCase().includes(trimmed) ||
          r.email.toLowerCase().includes(trimmed),
      )
    : [];

  return (
    <Card className="space-y-3 border-[#1b4d3e]/30 bg-[#dfece5]/35 dark:border-[#52997c]/35 dark:bg-[#19332a]/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-bold text-[#143d30] dark:text-[#b4decb]">
            <QrCode className="h-4 w-4" aria-hidden="true" />
            Gate QR check-in
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Checked in: <strong className="font-mono-tech">{checkedInCount} / {totalCount}</strong> ({pct}%)
          </p>
        </div>
        {cameraOpen ? (
          <Button variant="secondary" onClick={stopCamera} className="min-h-9 px-3 text-xs">
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Stop camera
          </Button>
        ) : (
          <Button onClick={() => void startCamera()} className="min-h-9 px-3 text-xs">
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            Scan QR
          </Button>
        )}
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full bg-[#1b4d3e] transition-all duration-300 dark:bg-[#52997c]"
          style={{ width: `${pct}%` }}
        />
      </div>

      {cameraOpen ? (
        <div className="relative overflow-hidden rounded-xl border border-[#1b4d3e]/40 bg-black">
          <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full object-cover" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-40 rounded-2xl border-2 border-[#f5d590]" />
          </div>
        </div>
      ) : null}

      {cameraError ? (
        <p className="text-xs font-medium text-[#842f15] dark:text-[#f2b59d]">{cameraError}</p>
      ) : null}

      {lastMatch ? (
        <div
          className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
            lastMatch.alreadyChecked
              ? 'bg-[#f5e8cc] text-[#6d4506] dark:bg-[#3b2c12] dark:text-[#f2cf84]'
              : lastMatch.label.startsWith('Checked in')
                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{lastMatch.label}</span>
        </div>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Manual fallback: search enrolment no, name or pass ID…"
          className="min-h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {trimmed ? (
        <div className="space-y-1.5">
          {quickResults.length === 0 ? (
            <p className="text-xs text-slate-500">No matching registration.</p>
          ) : (
            quickResults.slice(0, 6).map((reg) => (
              <div
                key={reg.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">{reg.userName}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {reg.enrolmentNo ?? reg.email}
                  </p>
                </div>
                {reg.checkedInAt ? (
                  <Badge tone="green">Checked in</Badge>
                ) : (
                  <Button
                    onClick={() => {
                      triggerHaptic('success');
                      onCheckIn(reg.id);
                    }}
                    className="min-h-8 px-2.5 text-[11px]"
                  >
                    Check in
                  </Button>
                )}
              </div>
            ))
          )}
        </div>
      ) : null}
    </Card>
  );
}
