export default function RecommendationCard({ title, recommendation, actions, explanation }) {
  return (
    <div className="col-span-2 rounded-2xl border border-white/10 bg-black/10 p-3">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-300">Maintenance Recommendation</p>
      <p className="mt-2 text-lg font-semibold text-white">{title || 'Awaiting Recommendation'}</p>
      <p className="mt-2 leading-6">{recommendation || 'Run analysis on buffered USB data to generate a recommendation.'}</p>
      {actions?.length ? (
        <div className="mt-3 space-y-2">
          {actions.map((action) => (
            <div key={action} className="rounded-xl border border-slate-800 px-3 py-2 text-sm text-slate-200">
              {action}
            </div>
          ))}
        </div>
      ) : null}
      <p className="mt-3 text-sm text-slate-300">{explanation || 'Explanation will be generated from signal patterns and model output.'}</p>
    </div>
  );
}
