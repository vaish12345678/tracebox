export function SkeletonRows({ rows = 5, columns = 5 }) {
  return (
    <div className="divide-y divide-slate-200 dark:divide-slate-800">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="grid gap-4 px-5 py-3.5 items-center" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }).map((__, cIdx) => (
            <div
              key={cIdx}
              className="h-4 rounded bg-slate-200/70 dark:bg-slate-800/80 animate-pulse"
              style={{ width: cIdx === 0 ? '60%' : cIdx === columns - 1 ? '45%' : '80%' }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
