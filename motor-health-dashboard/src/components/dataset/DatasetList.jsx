import { Trash2 } from 'lucide-react';

export default function DatasetList({ datasets, onDelete }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Datasets</p>
        <p className="mt-1 text-sm text-slate-400">
          Recorded raw datasets for the selected motor. These are the source data blocks used for training and for historical health estimation.
        </p>
      </div>
      <div className="mb-4 grid gap-3 text-sm text-slate-300 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">What Is Stored</p>
          <p className="mt-2">Raw IMU samples, raw microphone samples, timestamps, speed label, and duration metadata.</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">What It Is Used For</p>
          <p className="mt-2">Feature extraction, model training, dataset-based analysis, and future comparison across conditions.</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">Before Deleting</p>
          <p className="mt-2">Delete only if you no longer need the raw training data for this motor.</p>
        </div>
      </div>
      <div className="space-y-2">
        {datasets.length === 0 ? (
          <p className="text-sm text-slate-500">No datasets recorded for this motor yet.</p>
        ) : datasets.map((dataset) => (
          <div key={dataset.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-sm">
            <div>
              <p className="font-semibold text-slate-100">{dataset.condition_label}</p>
              <p className="text-xs text-slate-500">{dataset.speed_label || 'Speed N/A'} | {dataset.duration_sec}s | {dataset.sampling_rate} Hz</p>
            </div>
            <button onClick={() => onDelete(dataset.id)} className="text-slate-500 hover:text-red-300">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
