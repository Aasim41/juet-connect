import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { triggerHaptic } from '../lib/haptics';

const THRESHOLD_PX = 72;

export function PullToRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => void;
  children: ReactNode;
}) {
  const startYRef = useRef<number | null>(null);
  const [pullPx, setPullPx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY > 4 || refreshing) return;
    startYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null || refreshing) return;
    const currentY = e.touches[0]?.clientY ?? startYRef.current;
    const delta = currentY - startYRef.current;
    if (delta > 0 && window.scrollY <= 4) {
      setPullPx(Math.min(96, delta * 0.55));
    }
  };

  const handleTouchEnd = () => {
    if (startYRef.current === null) return;
    const shouldRefresh = pullPx >= THRESHOLD_PX;
    startYRef.current = null;
    if (shouldRefresh) {
      triggerHaptic('medium');
      setRefreshing(true);
      setPullPx(44);
      onRefresh();
      window.setTimeout(() => {
        setRefreshing(false);
        setPullPx(0);
      }, 650);
    } else {
      setPullPx(0);
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative"
    >
      {pullPx > 8 ? (
        <div
          aria-live="polite"
          className="pointer-events-none flex items-center justify-center overflow-hidden transition-all duration-150"
          style={{ height: `${Math.min(52, pullPx)}px` }}
        >
          <span className="glass-surface inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-[#1b4d3e] dark:text-[#78be9f]">
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {refreshing ? 'Refreshing…' : pullPx >= THRESHOLD_PX ? 'Release to refresh' : 'Pull to refresh'}
          </span>
        </div>
      ) : null}
      {children}
    </div>
  );
}
