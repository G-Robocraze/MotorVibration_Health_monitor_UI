export default function HealthScoreGauge({ score }) {
  const value = Number(score || 0);
  const tone = value >= 90 ? 'text-emerald-300' : value >= 70 ? 'text-cyan-300' : value >= 50 ? 'text-amber-300' : 'text-red-300';
  return (
    <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-300">Health Score</p>
      <p className={`mt-2 text-3xl font-bold ${tone}`}>{score ?? '--'}</p>
    </div>
  );
}
