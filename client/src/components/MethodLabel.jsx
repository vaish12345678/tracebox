const METHOD_STYLES = {
  GET: 'text-emerald-700 dark:text-emerald-400',
  POST: 'text-blue-700 dark:text-blue-400',
  PUT: 'text-amber-700 dark:text-amber-400',
  PATCH: 'text-indigo-700 dark:text-indigo-400',
  DELETE: 'text-red-700 dark:text-red-400',
};

export function MethodLabel({ method }) {
  const upper = String(method || 'GET').toUpperCase();
  const color = METHOD_STYLES[upper] || 'text-slate-700 dark:text-slate-300';
  return (
    <span className={`font-mono text-xs font-semibold tabular-nums tracking-tight whitespace-nowrap ${color}`}>
      {upper}
    </span>
  );
}
