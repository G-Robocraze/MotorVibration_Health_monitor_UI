const metricLabels = {
  accuracy: 'Classification Accuracy',
  precision: 'Precision',
  recall: 'Recall',
  f1: 'F1 Score',
  mae: 'Mean Absolute Error',
  health_score_accuracy_proxy: 'Health Score Quality Proxy',
  trained_on_normal_windows: 'Normal Training Windows',
};

function formatMetricValue(value) {
  return typeof value === 'number' ? value.toFixed(3) : value;
}

export default function ModelMetrics({ metrics }) {
  const entries = Object.entries(metrics || {});
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Model Metrics</p>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">No metrics available.</p>
      ) : entries.map(([key, value]) => (
        <div key={key} className="mt-2 rounded-xl border border-slate-900 px-3 py-2 text-sm text-slate-200">
          <p className="font-medium text-slate-100">{metricLabels[key] || key}</p>
          <p className="mt-1 text-slate-300">{formatMetricValue(value)}</p>
        </div>
      ))}
    </div>
  );
}
