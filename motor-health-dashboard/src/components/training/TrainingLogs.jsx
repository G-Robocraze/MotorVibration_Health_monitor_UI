export default function TrainingLogs({ logs }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Training Notes</p>
      {(logs || []).length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">Training jobs run synchronously in the baseline implementation.</p>
      ) : logs.map((log, index) => <p key={index} className="mt-2 text-sm text-slate-200">{log}</p>)}
    </div>
  );
}
