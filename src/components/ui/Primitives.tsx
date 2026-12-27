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
      className={`card-editorial rounded-xl border border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 sm:rounded-2xl sm:p-4 ${className}`}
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
  tone?: 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'slate';
}) {
  const styles: Record<string, string> = {
    neutral: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    blue: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
    green: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
    amber: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
    red: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
    slate: 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
  };
  return (
    <span
      className={`font-ui inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide ${styles[tone]}`}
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
      'bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900 disabled:bg-slate-300 disabled:text-slate-600 dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-700 dark:disabled:text-slate-400',
    secondary:
      'border border-slate-300 bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
    danger:
      'bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50 dark:bg-rose-600 dark:hover:bg-rose-500',
    ghost:
      'text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800',
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`font-ui inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold tracking-tight transition-all active:scale-[0.98] sm:min-h-11 sm:px-4 sm:text-base ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h1 className="font-editorial text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-0.5 text-sm leading-snug text-slate-600 dark:text-slate-400">{subtitle}</p>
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
