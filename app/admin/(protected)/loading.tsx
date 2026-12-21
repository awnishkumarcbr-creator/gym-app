export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-72 rounded-lg bg-slate-200/60" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="gym-card h-28 p-4">
            <div className="h-8 w-8 rounded-xl bg-slate-200/80" />
            <div className="mt-4 h-3 w-20 rounded bg-slate-200/70" />
            <div className="mt-2 h-6 w-14 rounded bg-slate-200/90" />
          </div>
        ))}
      </div>
      <div className="gym-card h-64 p-5">
        <div className="h-5 w-44 rounded bg-slate-200/80" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
