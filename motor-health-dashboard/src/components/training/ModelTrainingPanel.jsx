import ModelMetrics from './ModelMetrics';
import TrainingLogs from './TrainingLogs';

const taskHelp = {
  'Fault Classification': 'Predicts which labeled condition the motor most closely matches.',
  'Anomaly Detection': 'Learns normal behavior first, then flags unknown or unusual patterns.',
  'Health Score Regression': 'Estimates an overall health score from the selected historical datasets.',
};

export default function ModelTrainingPanel({
  trainingConfig,
  onTrainingChange,
  models,
  datasets,
  selectedDatasetIds,
  onToggleDataset,
  onTrain,
  onDeleteModel,
  tasks,
  modelOptions,
  isTraining,
}) {
  const selectedCount = selectedDatasetIds.length;

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">Model Training</p>
        <p className="mt-1 text-sm text-slate-400">
          Train a motor-specific model from the recorded datasets listed below. Each model is scoped only to the selected motor.
        </p>
      </div>

      <div className="mb-4 grid gap-3 text-sm text-slate-300 xl:grid-cols-3">
        <div className="rounded-2xl border border-violet-500/20 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">What Training Does</p>
          <p className="mt-2">Loads raw windows, extracts signal features, scales the features, fits the selected model, and saves the trained result.</p>
        </div>
        <div className="rounded-2xl border border-violet-500/20 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">Stable Options</p>
          <p className="mt-2">Supervised: RandomForest, SVM</p>
          <p className="mt-1">Anomaly: IsolationForest, OneClassSVM</p>
        </div>
        <div className="rounded-2xl border border-violet-500/20 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">Current Selection</p>
          <p className="mt-2">Datasets selected: {selectedCount}</p>
          <p className="mt-1">Task: {trainingConfig.task_type}</p>
          <p className="mt-1">Algorithm: {trainingConfig.model_type}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Model Name</label>
          <p className="mb-2 text-xs text-slate-500">A saved label for the trained model version for this motor.</p>
          <input
            value={trainingConfig.model_name}
            onChange={(event) => onTrainingChange('model_name', event.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Training Task</label>
            <p className="mb-2 text-xs text-slate-500">What the trained model should predict when used later.</p>
            <select
              value={trainingConfig.task_type}
              onChange={(event) => onTrainingChange('task_type', event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-400"
            >
              {tasks.map((task) => <option key={task} value={task}>{task}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Algorithm</label>
            <p className="mb-2 text-xs text-slate-500">Which supported ML algorithm should be used for the selected task.</p>
            <select
              value={trainingConfig.model_type}
              onChange={(event) => onTrainingChange('model_type', event.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-violet-400"
            >
              {modelOptions.map((model) => <option key={model} value={model}>{model}</option>)}
            </select>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3 text-sm text-slate-300">
          <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Selected Task Meaning</p>
          <p className="mt-2">{taskHelp[trainingConfig.task_type] || 'Choose a task to define what the trained model should output.'}</p>
        </div>

        <div className="max-h-52 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950 p-3">
          <p className="mb-2 text-xs uppercase tracking-[0.16em] text-slate-500">Datasets Used For Training</p>
          {datasets.length === 0 ? (
            <p className="text-sm text-slate-500">No datasets available.</p>
          ) : datasets.map((dataset) => (
            <label key={dataset.id} className="mb-2 flex items-center justify-between rounded-xl border border-slate-900 px-3 py-2 text-sm text-slate-200">
              <div>
                <p className="font-medium text-slate-100">{dataset.condition_label}</p>
                <p className="text-xs text-slate-500">{dataset.speed_label || 'Speed N/A'} | {dataset.duration_sec}s | {dataset.sampling_rate} Hz</p>
              </div>
              <input type="checkbox" checked={selectedDatasetIds.includes(dataset.id)} onChange={() => onToggleDataset(dataset.id)} />
            </label>
          ))}
        </div>

        <button onClick={onTrain} disabled={isTraining || selectedCount === 0} className="w-full rounded-xl bg-violet-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50">
          {isTraining ? 'Training...' : 'Train Model'}
        </button>

        <TrainingLogs logs={[]} />

        <div className="space-y-2">
          {models.length === 0 ? (
            <p className="text-sm text-slate-500">No trained models for this motor.</p>
          ) : models.map((model) => (
            <div key={model.id} className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-white">{model.model_name}</p>
                  <p className="text-xs text-slate-500">{model.task_type} | {model.model_type}</p>
                </div>
                <button onClick={() => onDeleteModel(model.id)} className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-200">Delete</button>
              </div>
              <div className="mt-3 rounded-2xl border border-slate-800 bg-black/10 p-3 text-sm text-slate-300">
                <p className="text-xs uppercase tracking-[0.16em] text-slate-500">What This Model Does</p>
                <p className="mt-2">
                  This saved model uses extracted vibration and microphone features from the selected motor datasets and is ready to be used for live or saved-dataset analysis.
                </p>
              </div>
              <ModelMetrics metrics={model.metrics} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
