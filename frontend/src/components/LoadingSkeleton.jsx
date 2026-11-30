export default function LoadingSkeleton({ lines = 4 }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm animate-pulse space-y-4">
      <div className="h-5 bg-slate-200 rounded w-1/3" />
      <div className="space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-4 bg-slate-100 rounded"
            style={{ width: `${Math.max(45, 95 - i * 12)}%` }}
          />
        ))}
      </div>
    </div>
  );
}
