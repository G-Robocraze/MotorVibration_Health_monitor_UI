import { Activity } from 'lucide-react';

import HealthScoreGauge from './HealthScoreGauge';
import RecommendationCard from './RecommendationCard';

export default function PredictionResultCard({ result }) {
  const analysisSource = result?.analysis_source === 'saved_dataset'
    ? 'Saved Dataset'
    : result?.analysis_source === 'live_usb_buffer'
      ? 'Live USB Buffer'
      : null;

  return (
    <section className="rounded-3xl border border-cyan-500/30 bg-slate-900/70 p-5 text-slate-100">
      <div className="mb-4 flex items-center gap-3">
        <Activity className="h-6 w-6 text-cyan-300" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Analysis Result Panel</p>
          <h3 className="mt-1 text-2xl font-bold">{result?.predicted_condition || 'Awaiting Analysis'}</h3>
          {analysisSource ? (
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-slate-400">
              Source: {analysisSource}
              {result?.dataset?.condition_label ? ` | Dataset: ${result.dataset.condition_label}` : ''}
            </p>
          ) : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <HealthScoreGauge score={result?.health_score ? Number(result.health_score).toFixed(1) : '--'} />
        <div className="rounded-2xl border border-white/10 bg-black/10 p-3">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-300">Confidence</p>
          <p className="mt-2 text-lg font-semibold">{result?.confidence !== undefined ? `${(Number(result.confidence) * 100).toFixed(1)}%` : '--'}</p>
          <p className="mt-2 text-xs text-slate-400">Severity: {result?.severity || '--'}</p>
          <p className="mt-1 text-xs text-slate-400">Anomaly Score: {result?.anomaly_score ?? '--'}</p>
        </div>
        <RecommendationCard
          title={result?.recommendation_title}
          recommendation={result?.recommendation}
          actions={result?.recommendation_actions}
          explanation={result?.explanation}
        />
      </div>
    </section>
  );
}
