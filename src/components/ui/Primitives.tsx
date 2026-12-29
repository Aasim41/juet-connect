import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import type { ListViewState, RegistrationStatus } from '../../lib/types';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`card-editorial glass-surface rounded-2xl border p-4 ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?:
    | 'neutral'
    | 'blue'
    | 'green'
    | 'amber'
    | 'red'
    | 'slate'
    | 'forest'
    | 'terracotta'
    | 'ochre'
    | 'burgundy'
    | 'teal'
    | 'plum'
    | 'olive'
    | 'coral';
}) {
  const styles: Record<string, string> = {
    neutral: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    blue: 'bg-[#dfece5] text-[#143d30] dark:bg-[#19332a] dark:text-[#b4decb]',
    forest: 'bg-[#dfece5] text-[#143d30] dark:bg-[#19332a] dark:text-[#b4decb]',
    green: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
    amber: 'bg-[#f5e8cc] text-[#6d4506] dark:bg-[#3b2c12] dark:text-[#f2cf84]',
    ochre: 'bg-[#f5e8cc] text-[#6d4506] dark:bg-[#3b2c12] dark:text-[#f2cf84]',
    terracotta: 'bg-[#f6e1d9] text-[#842f15] dark:bg-[#3d2118] dark:text-[#f2b59d]',
    burgundy: 'bg-[#f1dce2] text-[#5e1528] dark:bg-[#3b1923] dark:text-[#ebb2c0]',
    teal: 'bg-[#d9ebe9] text-[#154241] dark:bg-[#173332] dark:text-[#a8dcd9]',
    plum: 'bg-[#eedee9] text-[#4d2043] dark:bg-[#341c2f] dark:text-[#e5b7db]',
    olive: 'bg-[#e3ebda] text-[#354918] dark:bg-[#232f13] dark:text-[#c7df9e]',
    coral: 'bg-[#f8dfdc] text-[#7e221b] dark:bg-[#3b1b18] dark:text-[#f3bbb5]',
    red: 'bg-[#f1dce2] text-[#5e1528] dark:bg-[#3b1923] dark:text-[#ebb2c0]',
    slate: 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
  };
  return (
    <span
      className={`font-ui inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: RegistrationStatus }) {
  const map: Record<RegistrationStatus, { label: string; tone: 'green' | 'amber' | 'blue' | 'red' | 'neutral' }> = {
    confirmed: { label: 'Confirmed', tone: 'green' },
    awaiting_payment: { label: 'Awaiting payment', tone: 'amber' },
    under_review: { label: 'Under review', tone: 'blue' },
    rejected: { label: 'Rejected', tone: 'red' },
    cancelled: { label: 'Cancelled', tone: 'neutral' },
  };
  const info = map[status];
  return <Badge tone={info.tone}>{info.label}</Badge>;
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: () => void;
}) {
  const styles: Record<string, string> = {
    primary:
      'btn-forest text-white disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none dark:disabled:bg-slate-700 dark:disabled:text-slate-400',
    secondary:
      'glass-surface border text-slate-900 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-100 dark:hover:bg-slate-800',
    danger:
      'bg-[#8f243b] text-white hover:bg-[#731c2f] disabled:opacity-50',
    ghost:
      'text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800',
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`font-ui inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold tracking-tight transition-all active:scale-[0.98] ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  overline,
  action,
}: {
  title: string;
  subtitle?: string;
  overline?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 space-y-1">
        {overline ? (
          <p className="type-overline text-blue-700 dark:text-blue-300">{overline}</p>
        ) : null}
        <h1 className="type-headline text-slate-900 dark:text-slate-50">
          {title}
        </h1>
        {subtitle ? (
          <p className="type-body-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function ListStateGuard({
  state,
  isEmpty,
  emptyTitle,
  emptyBody,
  emptyAction,
  errorTitle = 'Could not load this list',
  onRetry,
  children,
}: {
  state: ListViewState;
  isEmpty: boolean;
  emptyTitle: string;
  emptyBody: string;
  emptyAction?: ReactNode;
  errorTitle?: string;
  onRetry?: () => void;
  children: ReactNode;
}) {
  if (state === 'loading') {
    return (
      <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-700 dark:text-blue-400" aria-hidden="true" />
        <p className="text-base text-slate-600 dark:text-slate-400">Loading…</p>
      </Card>
    );
  }

  if (state === 'error') {
    return (
      <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <AlertCircle className="h-8 w-8 text-rose-600 dark:text-rose-400" aria-hidden="true" />
        <div>
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{errorTitle}</p>
          <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
            Check your connection and try again.
          </p>
        </div>
        {onRetry ? (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </Card>
    );
  }

  if (state === 'empty' || isEmpty) {
    return (
      <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <Inbox className="h-8 w-8 text-slate-400 dark:text-slate-500" aria-hidden="true" />
        <div>
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{emptyTitle}</p>
          <p className="mt-1 text-base text-slate-600 dark:text-slate-400">{emptyBody}</p>
        </div>
        {emptyAction}
      </Card>
    );
  }

  return <>{children}</>;
}
