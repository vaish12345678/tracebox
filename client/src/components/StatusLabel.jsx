import { AlertCircle, CheckCircle2, Clock, Inbox } from 'lucide-react';

const STATUS_MAP = {
  Forwarded: {
    color: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  Failed: {
    color: 'text-red-700 dark:text-red-400',
    Icon: AlertCircle,
  },
  Pending: {
    color: 'text-amber-700 dark:text-amber-400',
    Icon: Clock,
  },
  Received: {
    color: 'text-slate-600 dark:text-slate-400',
    Icon: Inbox,
  },
  Captured: {
    color: 'text-blue-700 dark:text-blue-400',
    Icon: CheckCircle2,
  },
};

export function StatusLabel({ status }) {
  const entry = STATUS_MAP[status] || STATUS_MAP.Received;
  const Icon = entry.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${entry.color}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status || 'Received'}</span>
    </span>
  );
}
