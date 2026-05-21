const livePredictionItems = [
  'Predicted condition or fault class',
  'Health score from 0 to 100',
  'Severity level and confidence',
  'Anomaly score for unusual patterns',
  'Maintenance recommendation and explanation',
];

export default function RunAnalysisPanel({
  sampleLimit,
  onSampleLimitChange,
  onRun,
  onRunDataset,
  running,
  datasets,
  selectedDatasetId,
  onDatasetChange,
  usbConnected,
}) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Analysis Modes</p>
        <p className="mt-1 text-sm text-slate-400">
          Use this area after at least one model is trained. You can analyze either the latest live USB buffer or a previously saved dataset.
        </p>
      </div>

      <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/80 p-3">
        <p className="text-xs uppercase tracking-[0.16em] text-cyan-300">Live USB Analysis</p>
        <p className="mt-2 text-sm text-slate-300">
          This mode reads the most recent raw samples already buffered from the connected ESP32 stream.
        </p>
        <div className="mt-3 grid gap-3 xl:grid-cols-2">
          <div className="rounded-xl border border-slate-800 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Live Stream Status</p>
            <p className="mt-2 font-semibold text-white">{usbConnected ? 'Connected and ready for live analysis' : 'USB not connected right now'}</p>
          </div>
          <div className="rounded-xl border border-slate-800 p-3">
            <label className="text-xs uppercase tracking-[0.16em] text-slate-500">Buffered Sample Count</label>
            <p className="mt-2 text-sm text-slate-300">How many latest raw samples should be used from the live USB buffer.</p>
            <input
              type="number"
              min="256"
              max="8192"
              value={sampleLimit}
              onChange={(event) => onSampleLimitChange(event.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>
        </div>
        <div className="mt-3 grid gap-2 text-sm text-slate-200">
          {livePredictionItems.map((item) => (
            <div key={item} className="rounded-xl border border-slate-800 px-3 py-2">
              {item}
            </div>
          ))}
        </div>
        <button
          onClick={onRun}
          disabled={running}
          className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
        >
          {running ? 'Running...' : 'Run Live Analysis'}
        </button>
      </div>

      <div className="mt-5 rounded-2xl border border-emerald-500/20 bg-slate-950/80 p-3">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-300">Saved Dataset Analysis</p>
        <p className="mt-2 text-sm text-slate-300">
          This mode estimates the health of the motor from a recorded dataset without needing the ESP32 to be live.
        </p>
        <label className="mt-3 block text-xs uppercase tracking-[0.16em] text-slate-500">Dataset To Analyze</label>
        <p className="mt-2 text-sm text-slate-300">Choose the historical dataset that should be passed through the latest trained model for this motor.</p>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <select
            value={selectedDatasetId}
            onChange={(event) => onDatasetChange(event.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400"
          >
            <option value="">Select saved dataset</option>
            {datasets.map((dataset) => (
              <option key={dataset.id} value={dataset.id}>
                {dataset.condition_label} | {dataset.speed_label || 'Speed N/A'} | {dataset.duration_sec}s
              </option>
            ))}
          </select>
          <button
            onClick={onRunDataset}
            disabled={running || !selectedDatasetId}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            Estimate Dataset Health
          </button>
        </div>
      </div>
    </section>
  );
}
