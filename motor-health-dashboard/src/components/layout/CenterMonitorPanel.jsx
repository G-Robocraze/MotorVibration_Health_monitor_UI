import DatasetList from '../dataset/DatasetList';
import LiveFFTGraph from '../graphs/LiveFFTGraph';
import LiveTimeGraph from '../graphs/LiveTimeGraph';
import RunAnalysisPanel from '../prediction/RunAnalysisPanel';
import PredictionResultCard from '../prediction/PredictionResultCard';
import ModelTrainingPanel from '../training/ModelTrainingPanel';
import DeviceStatusCard from '../usb/DeviceStatusCard';
import SerialConsole from '../usb/SerialConsole';

function WorkflowBanner() {
  return (
    <section className="rounded-3xl border border-cyan-500/20 bg-slate-900/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Center Workflow</p>
      <div className="mt-3 grid gap-3 text-sm text-slate-300 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">1. Observe Live Signal</p>
          <p className="mt-2">Watch raw vibration, microphone signal, FFT plots, and device status in real time.</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">2. Use Recorded Data</p>
          <p className="mt-2">Review saved datasets, estimate health from previous recordings, and compare conditions.</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3">
          <p className="font-semibold text-white">3. Train And Reuse Models</p>
          <p className="mt-2">Train a motor-specific model, review what it learned, and reuse it for live or historical analysis.</p>
        </div>
      </div>
    </section>
  );
}

export default function CenterMonitorPanel({
  activeMotor,
  liveSnapshot,
  predictionResult,
  analysisSampleLimit,
  onAnalysisSampleLimitChange,
  onRunAnalysis,
  onRunDatasetAnalysis,
  analysisLoading,
  datasets,
  datasetAnalysisId,
  onDatasetAnalysisChange,
  onDeleteDataset,
  trainingConfig,
  onTrainingChange,
  models,
  selectedDatasetIds,
  onToggleDataset,
  onTrainModel,
  onDeleteModel,
  trainingTasks,
  trainingModels,
  isTraining,
}) {
  const vibrationFftData = liveSnapshot.vibration_fft.frequencies.map((frequency, index) => ({
    frequency,
    magnitude: liveSnapshot.vibration_fft.magnitudes[index] || 0,
  }));
  const audioFftData = liveSnapshot.audio_fft.frequencies.map((frequency, index) => ({
    frequency,
    magnitude: liveSnapshot.audio_fft.magnitudes[index] || 0,
  }));

  return (
    <main className="border-b border-slate-900/40 px-5 py-5 xl:border-b-0 xl:border-r xl:border-slate-900/60">
      <div className="mb-5 border-b border-slate-800 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">Active Motor</p>
        <h2 className="mt-2 text-3xl font-bold text-white">{activeMotor?.name || 'Select a motor'}</h2>
        <p className="mt-2 max-w-4xl text-sm text-slate-400">USB-only raw acquisition, FFT analysis, dataset collection, model training, and predictive maintenance diagnostics.</p>
      </div>
      <div className="space-y-5">
        <WorkflowBanner />
        <DeviceStatusCard status={liveSnapshot.device_status} />
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
          <SerialConsole entries={liveSnapshot.console} />
          <PredictionResultCard result={predictionResult} />
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <LiveTimeGraph title="Vibration Raw Signal" accent="#22d3ee" data={liveSnapshot.vibration_points} />
          <LiveTimeGraph title="Microphone Raw Signal" accent="#34d399" data={liveSnapshot.audio_points} />
          <LiveFFTGraph title="Vibration FFT" accent="#38bdf8" data={vibrationFftData} />
          <LiveFFTGraph title="Audio FFT" accent="#10b981" data={audioFftData} />
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <RunAnalysisPanel
            sampleLimit={analysisSampleLimit}
            onSampleLimitChange={onAnalysisSampleLimitChange}
            onRun={onRunAnalysis}
            onRunDataset={onRunDatasetAnalysis}
            running={analysisLoading}
            datasets={datasets}
            selectedDatasetId={datasetAnalysisId}
            onDatasetChange={onDatasetAnalysisChange}
            usbConnected={liveSnapshot.device_status.connection_status === 'Connected'}
          />
          <DatasetList datasets={datasets} onDelete={onDeleteDataset} />
        </div>

        <ModelTrainingPanel
          trainingConfig={trainingConfig}
          onTrainingChange={onTrainingChange}
          models={models}
          datasets={datasets}
          selectedDatasetIds={selectedDatasetIds}
          onToggleDataset={onToggleDataset}
          onTrain={onTrainModel}
          onDeleteModel={onDeleteModel}
          tasks={trainingTasks}
          modelOptions={trainingModels}
          isTraining={isTraining}
        />
      </div>
    </main>
  );
}
