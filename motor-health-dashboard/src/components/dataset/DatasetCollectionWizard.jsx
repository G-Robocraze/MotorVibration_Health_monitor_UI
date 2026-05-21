import CollectionTimer from './CollectionTimer';

export default function DatasetCollectionWizard({
  conditionOptions,
  speedOptions,
  draft,
  onDraftChange,
  onStart,
  onPause,
  onResume,
  onStop,
  onDiscard,
  activeCollection,
  ambientCalibrationDraft,
  onAmbientCalibrationDraftChange,
  onStartAmbientCalibration,
  onStopAmbientCalibration,
  onDiscardAmbientCalibration,
  activeAmbientCalibration,
  ambientCalibrationProfile,
}) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">Dataset Collection</p>
        <p className="mt-1 text-sm text-slate-400">Guided raw USB data recording with ambient-noise calibration and countdown timers.</p>
      </div>

      <div className="space-y-5">
        <div className="rounded-2xl border border-cyan-500/20 bg-slate-950/80 p-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">Ambient Audio Calibration</p>
          <p className="mt-2 text-sm text-slate-300">
            Record room and environmental sound with the motor off. The software uses this background audio profile to suppress matching ambient noise during training and analysis.
          </p>
          <div className="mt-3">
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Calibration Duration In Seconds
            </label>
            <input
              type="number"
              min="5"
              step="5"
              value={ambientCalibrationDraft.duration_sec}
              onChange={(event) => onAmbientCalibrationDraftChange('duration_sec', event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400"
            />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <button onClick={onStartAmbientCalibration} disabled={!!activeAmbientCalibration} className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">
              Start Calibration
            </button>
            <button onClick={onStopAmbientCalibration} disabled={!activeAmbientCalibration} className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 disabled:opacity-50">
              Stop & Save
            </button>
            <button onClick={onDiscardAmbientCalibration} disabled={!activeAmbientCalibration} className="rounded-xl border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-200 disabled:opacity-50">
              Discard
            </button>
          </div>
          <div className="mt-3">
            <CollectionTimer
              activeProcess={activeAmbientCalibration}
              idleMessage="No active ambient audio calibration. Start one with the motor off to capture environmental sound."
              title="Ambient Calibration Timer"
              accentClassName="border-cyan-500/30 bg-cyan-500/10 text-cyan-100"
              detailLines={[
                ['Packets', activeAmbientCalibration?.packet_count || 0],
              ]}
              onComplete={onStopAmbientCalibration}
            />
          </div>
          {ambientCalibrationProfile ? (
            <div className="mt-3 rounded-2xl border border-cyan-500/20 bg-black/10 p-3 text-sm text-slate-300">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-200">Latest Saved Calibration</p>
              <p className="mt-2 text-slate-200">Captured samples: {ambientCalibrationProfile.sample_count}</p>
              <p className="text-slate-300">Duration: {ambientCalibrationProfile.duration_sec}s</p>
              <p className="text-slate-300">Noise floor: {Number(ambientCalibrationProfile.profile?.noise_floor || 0).toFixed(2)}</p>
            </div>
          ) : null}
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Condition Label
            </label>
            <p className="mb-2 text-xs text-slate-500">
              What motor state or fault you are recording for training, for example Idle, Full Speed, or Loose Shaft.
            </p>
            <select value={draft.condition_label} onChange={(event) => onDraftChange('condition_label', event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400">
              {conditionOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Speed Setting
            </label>
            <p className="mb-2 text-xs text-slate-500">
              The manual speed level you will set on the motor before recording starts.
            </p>
            <select value={draft.speed_label} onChange={(event) => onDraftChange('speed_label', event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400">
              {speedOptions.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Recording Duration In Seconds
            </label>
            <p className="mb-2 text-xs text-slate-500">
              How long the software should capture raw USB sensor data for this dataset.
            </p>
            <input type="number" min="60" step="30" value={draft.duration_sec} onChange={(event) => onDraftChange('duration_sec', event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400" />
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 text-sm text-slate-300">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Operator Instruction</p>
            Set the motor speed knob to <span className="font-semibold text-white">{draft.speed_label}</span>, wait until speed is stable, then start collection.
          </div>
          <CollectionTimer
            activeProcess={activeCollection}
            idleMessage="No active collection. Fill the fields above, then click Start Collection."
            title="Active Collection"
            accentClassName="border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
            detailLines={[
              ['Speed Setting', activeCollection?.speed_label || '--'],
              ['Packets', activeCollection?.packet_count || 0],
            ]}
            onComplete={onStop}
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={onStart} disabled={!!activeCollection} className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">Start Collection</button>
        <button onClick={activeCollection?.state === 'paused' ? onResume : onPause} disabled={!activeCollection} className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 disabled:opacity-50">
          {activeCollection?.state === 'paused' ? 'Resume' : 'Pause'}
        </button>
        <button onClick={onStop} disabled={!activeCollection} className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 disabled:opacity-50">Stop & Save</button>
        <button onClick={onDiscard} disabled={!activeCollection} className="rounded-xl border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-200 disabled:opacity-50">Discard</button>
      </div>
    </section>
  );
}
