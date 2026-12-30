import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ArrowDownToLine, X } from 'lucide-react';

export const APP_VERSION = '1.0.23';
const DISMISS_KEY = 'juet-connect-update-dismissed';

interface UpdateInfo {
  tag: string;
  url: string;
}

function compareSemver(remote: string, current: string): number {
  const r = remote.replace(/^v/i, '').split('.').map((n) => Number(n) || 0);
  const c = current.replace(/^v/i, '').split('.').map((n) => Number(n) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((r[i] ?? 0) !== (c[i] ?? 0)) return (r[i] ?? 0) - (c[i] ?? 0);
  }
  return 0;
}

export function UpdateBanner() {
  const [update, setUpdate] = useState<UpdateInfo | null>(null);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;

    void fetch('https://api.github.com/repos/Aasim41/juet-connect/releases/latest')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { tag_name?: string; assets?: Array<{ browser_download_url?: string; name?: string }> } | null) => {
        if (!active || !json?.tag_name) return;
        const dismissed = localStorage.getItem(DISMISS_KEY);
        if (dismissed === json.tag_name) return;
        if (compareSemver(json.tag_name, APP_VERSION) > 0) {
          const apk = json.assets?.find((a) => a.name?.endsWith('.apk'))?.browser_download_url;
          setUpdate({
            tag: json.tag_name,
            url: apk ?? 'https://github.com/Aasim41/juet-connect/releases/latest',
          });
        }
      })
      .catch(() => {
        // Silent fail when offline
      });

    return () => {
      active = false;
    };
  }, []);

  if (!update) return null;

  return (
    <div className="border-b border-[#c2841f]/40 bg-[#f5e8cc] px-4 py-2 text-xs dark:border-[#e2b04b]/35 dark:bg-[#3b2c12]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        <span className="font-semibold text-[#6d4506] dark:text-[#f2cf84]">
          JUET Connect {update.tag} is available.
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          <a
            href={update.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-ui inline-flex min-h-8 items-center gap-1 rounded-full bg-[#b84a27] px-3 text-[11px] font-bold text-white hover:opacity-90"
          >
            <ArrowDownToLine className="h-3 w-3" aria-hidden="true" />
            Update
          </a>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.setItem(DISMISS_KEY, update.tag);
              } catch {
                // Ignore storage errors
              }
              setUpdate(null);
            }}
            aria-label="Dismiss update banner"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6d4506] hover:bg-black/10 dark:text-[#f2cf84]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
