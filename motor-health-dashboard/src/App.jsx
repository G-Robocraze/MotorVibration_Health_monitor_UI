import { useEffect, useRef, useState } from 'react';

import MainLayout from './components/layout/MainLayout';
import LeftMotorPanel from './components/layout/LeftMotorPanel';
import CenterMonitorPanel from './components/layout/CenterMonitorPanel';
import RightControlPanel from './components/layout/RightControlPanel';
import api from './services/api';
import { usbApi } from './services/usbApi';
import { createLiveSocket } from './services/websocket';
import { emptyLiveSnapshot } from './state/liveDataStore';
import { defaultMotorForm } from './state/motorStore';
import { trainingModels, trainingTasks } from './state/trainingStore';
import { defaultUsbDraft } from './state/usbStore';

const conditionOptions = [
  'Idle',
  'Half Speed',
  'Full Speed',
  'Loose Mount',
  'Shaft Misalignment',
  'Uneven Shaft',
  'Bearing Fault',
  'Rotor Imbalance',
  'Load Variation',
  'Unknown Anomaly',
  'Custom',
];

const speedOptions = ['Idle', 'Half Speed', 'Full Speed', 'Custom'];

export default function App() {
  const [motors, setMotors] = useState([]);
  const [activeMotorId, setActiveMotorId] = useState(null);
  const [motorForm, setMotorForm] = useState({ id: null, ...defaultMotorForm });
  const [showMotorForm, setShowMotorForm] = useState(false);
  const [usbDraft, setUsbDraft] = useState(defaultUsbDraft);
  const [ports, setPorts] = useState([]);
  const [liveSnapshot, setLiveSnapshot] = useState(emptyLiveSnapshot);
  const [datasets, setDatasets] = useState([]);
  const [models, setModels] = useState([]);
  const [predictionResult, setPredictionResult] = useState(null);
  const [selectedDatasetIds, setSelectedDatasetIds] = useState([]);
  const [datasetAnalysisId, setDatasetAnalysisId] = useState('');
  const [collectionDraft, setCollectionDraft] = useState({
    condition_label: 'Idle',
    speed_label: 'Idle',
    duration_sec: 300,
  });
  const [activeCollection, setActiveCollection] = useState(null);
  const [ambientCalibrationDraft, setAmbientCalibrationDraft] = useState({
    duration_sec: 15,
  });
  const [activeAmbientCalibration, setActiveAmbientCalibration] = useState(null);
  const [ambientCalibrationProfile, setAmbientCalibrationProfile] = useState(null);
  const [trainingConfig, setTrainingConfig] = useState({
    model_name: 'Motor USB Baseline Model',
    model_type: 'RandomForest',
    task_type: 'Fault Classification',
  });
  const [analysisSampleLimit, setAnalysisSampleLimit] = useState(1024);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [operatorMessage, setOperatorMessage] = useState('Select a motor, connect the ESP32 over USB, and start raw acquisition.');

  const socketRef = useRef(null);
  const pollingRef = useRef(null);

  const activeMotor = motors.find((motor) => motor.id === activeMotorId) || null;

  const loadMotors = async () => {
    const response = await api.get('/motors');
    setMotors(response.data);
    if (!activeMotorId && response.data.length > 0) {
      await selectMotor(response.data[0].id);
    } else if (activeMotorId && !response.data.some((motor) => motor.id === activeMotorId)) {
      setActiveMotorId(response.data[0]?.id ?? null);
    }
  };

  const loadMotorScopedData = async (motorId) => {
    if (!motorId) {
      setDatasets([]);
      setModels([]);
      setPredictionResult(null);
      setDatasetAnalysisId('');
      setActiveAmbientCalibration(null);
      setAmbientCalibrationProfile(null);
      return;
    }
    const [datasetRes, modelRes, predictionRes, usbStatusRes, audioCalibrationRes] = await Promise.all([
      api.get('/datasets', { params: { motor_id: motorId } }),
      api.get('/training/jobs', { params: { motor_id: motorId } }),
      api.get('/predictions/latest', { params: { motor_id: motorId } }),
      usbApi.getStatus(),
      api.get('/analysis/audio-calibration', { params: { motor_id: motorId } }),
    ]);
    setDatasets(datasetRes.data);
    setModels(modelRes.data);
    setPredictionResult(predictionRes.data);
    setLiveSnapshot((current) => ({
      ...current,
      device_status: {
        ...current.device_status,
        ...usbStatusRes.data,
      },
    }));
    setPorts(usbStatusRes.data.available_ports || []);
    setUsbDraft((current) => ({
      port: current.port || usbStatusRes.data.port || '',
      baudRate: current.baudRate || usbStatusRes.data.baud_rate || 115200,
    }));
    setActiveAmbientCalibration(audioCalibrationRes.data.active);
    setAmbientCalibrationProfile(audioCalibrationRes.data.profile);
    setSelectedDatasetIds(datasetRes.data.map((dataset) => dataset.id));
    setDatasetAnalysisId((current) => {
      if (current && datasetRes.data.some((dataset) => String(dataset.id) === String(current))) {
        return current;
      }
      return datasetRes.data[0]?.id ? String(datasetRes.data[0].id) : '';
    });
  };

  const selectMotor = async (motorId) => {
    await api.post(`/motors/${motorId}/select`);
    setActiveMotorId(motorId);
  };

  useEffect(() => {
    loadMotors().catch((error) => {
      console.error(error);
      setOperatorMessage('Failed to load motor library.');
    });
  }, []);

  useEffect(() => {
    loadMotorScopedData(activeMotorId).catch((error) => {
      console.error(error);
      setOperatorMessage('Failed to load motor-scoped USB workstation data.');
    });
  }, [activeMotorId]);

  useEffect(() => {
    if (!activeMotorId) {
      return undefined;
    }
    if (socketRef.current) {
      socketRef.current.close();
    }
    const socket = createLiveSocket(activeMotorId, (snapshot) => setLiveSnapshot(snapshot));
    socketRef.current = socket;
    return () => socket.close();
  }, [activeMotorId]);

  useEffect(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
    }
    pollingRef.current = setInterval(() => {
      loadMotors().catch(console.error);
      loadMotorScopedData(activeMotorId).catch(console.error);
    }, 4000);
    return () => clearInterval(pollingRef.current);
  }, [activeMotorId]);

  const handleMotorFormChange = (field, value) => {
    setMotorForm((current) => ({ ...current, [field]: value }));
  };

  const handleMotorSave = async (event) => {
    event.preventDefault();
    const payload = {
      name: motorForm.name,
      motor_type: motorForm.motor_type,
      voltage: motorForm.voltage || null,
      rated_rpm: motorForm.rated_rpm ? Number(motorForm.rated_rpm) : null,
      description: motorForm.description || null,
    };
    if (motorForm.id) {
      await api.put(`/motors/${motorForm.id}`, payload);
      setOperatorMessage('Motor profile updated.');
    } else {
      await api.post('/motors', payload);
      setOperatorMessage('Motor profile added.');
    }
    setMotorForm({ id: null, ...defaultMotorForm });
    setShowMotorForm(false);
    await loadMotors();
  };

  const handleDeleteMotor = async (motorId) => {
    const confirmed = window.confirm('Delete this motor and all related datasets, models, and prediction history?');
    if (!confirmed) {
      return;
    }
    await api.delete(`/motors/${motorId}`);
    setOperatorMessage('Motor and related records deleted.');
    await loadMotors();
  };

  const handleConnectUsb = async () => {
    if (!activeMotorId) {
      setOperatorMessage('Select a motor before connecting USB.');
      return;
    }
    const response = await usbApi.connect({
      motor_id: activeMotorId,
      port: usbDraft.port,
      baud_rate: Number(usbDraft.baudRate),
    });
    setLiveSnapshot((current) => ({
      ...current,
      device_status: {
        ...current.device_status,
        ...response.data,
      },
    }));
    setOperatorMessage(`USB connected on ${usbDraft.port}.`);
  };

  const handleDisconnectUsb = async () => {
    const response = await usbApi.disconnect();
    setLiveSnapshot((current) => ({
      ...current,
      device_status: {
        ...current.device_status,
        ...response.data,
      },
    }));
    setOperatorMessage('USB disconnected.');
  };

  const handleSendUsbCommand = async (command) => {
    await usbApi.sendCommand(command);
    setOperatorMessage(`Sent USB command: ${command}`);
  };

  const handleStartCollection = async () => {
    if (!activeMotorId) {
      setOperatorMessage('Select a motor before starting collection.');
      return;
    }
    const response = await api.post('/datasets/collection/start', {
      motor_id: activeMotorId,
      ...collectionDraft,
      duration_sec: Number(collectionDraft.duration_sec),
      sampling_rate: 1000,
    });
    setActiveCollection(response.data);
    setOperatorMessage('Raw dataset collection started. Keep motor speed stable during recording. The countdown is now active.');
  };

  const handlePauseCollection = async () => {
    await api.post('/datasets/collection/pause');
    setActiveCollection((current) => current ? { ...current, state: 'paused' } : current);
  };

  const handleResumeCollection = async () => {
    await api.post('/datasets/collection/resume');
    setActiveCollection((current) => current ? { ...current, state: 'recording' } : current);
  };

  const handleStopCollection = async () => {
    await api.post('/datasets/collection/stop');
    setActiveCollection(null);
    setOperatorMessage('Collection stopped and saved.');
    await loadMotorScopedData(activeMotorId);
    await loadMotors();
  };

  const handleDiscardCollection = async () => {
    await api.post('/datasets/collection/discard');
    setActiveCollection(null);
    setOperatorMessage('Active raw collection discarded.');
  };

  const handleStartAmbientCalibration = async () => {
    if (!activeMotorId) {
      setOperatorMessage('Select a motor before starting ambient audio calibration.');
      return;
    }
    const response = await api.post('/analysis/audio-calibration/start', {
      motor_id: activeMotorId,
      duration_sec: Number(ambientCalibrationDraft.duration_sec),
    });
    setActiveAmbientCalibration(response.data);
    setOperatorMessage('Ambient audio calibration started. Keep the motor off and capture only background sound until the countdown completes.');
  };

  const handleStopAmbientCalibration = async () => {
    const response = await api.post('/analysis/audio-calibration/stop');
    setActiveAmbientCalibration(null);
    setAmbientCalibrationProfile(response.data);
    setOperatorMessage('Ambient audio calibration saved. Future training and analysis will suppress matching background noise.');
  };

  const handleDiscardAmbientCalibration = async () => {
    await api.post('/analysis/audio-calibration/discard');
    setActiveAmbientCalibration(null);
    setOperatorMessage('Ambient audio calibration discarded.');
  };

  const handleDeleteDataset = async (datasetId) => {
    await api.delete(`/datasets/${datasetId}`);
    setOperatorMessage('Dataset deleted.');
    await loadMotorScopedData(activeMotorId);
    await loadMotors();
  };

  const handleTrainingChange = (field, value) => {
    setTrainingConfig((current) => ({ ...current, [field]: value }));
  };

  const handleToggleDataset = (datasetId) => {
    setSelectedDatasetIds((current) => (
      current.includes(datasetId)
        ? current.filter((id) => id !== datasetId)
        : [...current, datasetId]
    ));
  };

  const handleTrainModel = async () => {
    setIsTraining(true);
    try {
      await api.post('/training/jobs', {
        motor_id: activeMotorId,
        dataset_ids: selectedDatasetIds,
        ...trainingConfig,
      });
      setOperatorMessage('Training completed for the selected motor.');
      await loadMotorScopedData(activeMotorId);
      await loadMotors();
    } catch (error) {
      console.error(error);
      setOperatorMessage(error?.response?.data?.detail || 'Training failed.');
    } finally {
      setIsTraining(false);
    }
  };

  const handleDeleteModel = async (modelId) => {
    await api.delete(`/training/jobs/${modelId}`);
    setOperatorMessage('Model deleted.');
    await loadMotorScopedData(activeMotorId);
  };

  const handleRunAnalysis = async () => {
    setAnalysisLoading(true);
    try {
      const response = await api.post('/predictions/run-analysis', {
        motor_id: activeMotorId,
        sample_limit: Number(analysisSampleLimit),
      });
      setPredictionResult(response.data);
      setOperatorMessage('Analysis completed on the latest buffered raw window.');
      await loadMotors();
    } catch (error) {
      console.error(error);
      setOperatorMessage(error?.response?.data?.detail || 'Analysis failed.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleRunDatasetAnalysis = async () => {
    if (!datasetAnalysisId) {
      setOperatorMessage('Select a saved dataset before estimating motor health from previous data.');
      return;
    }
    setAnalysisLoading(true);
    try {
      const response = await api.post('/predictions/run-dataset-analysis', {
        motor_id: activeMotorId,
        dataset_id: Number(datasetAnalysisId),
        sample_limit: 0,
      });
      setPredictionResult(response.data);
      setOperatorMessage('Analysis completed on the selected saved dataset.');
      await loadMotors();
    } catch (error) {
      console.error(error);
      setOperatorMessage(error?.response?.data?.detail || 'Saved dataset analysis failed.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  return (
    <MainLayout
      left={(
        <LeftMotorPanel
          motors={motors}
          activeMotorId={activeMotorId}
          onSelect={(motorId) => selectMotor(motorId).catch(console.error)}
          onEdit={(motor) => {
            setMotorForm({ ...motor });
            setShowMotorForm(true);
          }}
          onDelete={(motorId) => handleDeleteMotor(motorId).catch(console.error)}
          showForm={showMotorForm}
          onToggleForm={() => {
            setMotorForm({ id: null, ...defaultMotorForm });
            setShowMotorForm((current) => !current);
          }}
          motorForm={motorForm}
          onMotorFormChange={handleMotorFormChange}
          onMotorSave={handleMotorSave}
          onMotorCancel={() => {
            setMotorForm({ id: null, ...defaultMotorForm });
            setShowMotorForm(false);
          }}
        />
      )}
      center={(
        <CenterMonitorPanel
          activeMotor={activeMotor}
          liveSnapshot={liveSnapshot}
          predictionResult={predictionResult}
          analysisSampleLimit={analysisSampleLimit}
          onAnalysisSampleLimitChange={setAnalysisSampleLimit}
          onRunAnalysis={() => handleRunAnalysis().catch(console.error)}
          onRunDatasetAnalysis={() => handleRunDatasetAnalysis().catch(console.error)}
          analysisLoading={analysisLoading}
          datasets={datasets}
          datasetAnalysisId={datasetAnalysisId}
          onDatasetAnalysisChange={setDatasetAnalysisId}
          onDeleteDataset={(datasetId) => handleDeleteDataset(datasetId).catch(console.error)}
          trainingConfig={trainingConfig}
          onTrainingChange={handleTrainingChange}
          models={models}
          selectedDatasetIds={selectedDatasetIds}
          onToggleDataset={handleToggleDataset}
          onTrainModel={() => handleTrainModel().catch(console.error)}
          onDeleteModel={(modelId) => handleDeleteModel(modelId).catch(console.error)}
          trainingTasks={trainingTasks}
          trainingModels={trainingModels}
          isTraining={isTraining}
        />
      )}
      right={(
        <RightControlPanel
          usbDraft={usbDraft}
          ports={ports}
          liveSnapshot={liveSnapshot}
          onUsbDraftChange={(field, value) => setUsbDraft((current) => ({ ...current, [field]: value }))}
          onScanPorts={() => usbApi.scanPorts().then((response) => setPorts(response.data.ports))}
          onConnectUsb={() => handleConnectUsb().catch(console.error)}
          onDisconnectUsb={() => handleDisconnectUsb().catch(console.error)}
          onSendUsbCommand={(command) => handleSendUsbCommand(command).catch(console.error)}
          conditionOptions={conditionOptions}
          speedOptions={speedOptions}
          collectionDraft={collectionDraft}
          onCollectionDraftChange={(field, value) => setCollectionDraft((current) => ({ ...current, [field]: value }))}
          onStartCollection={() => handleStartCollection().catch(console.error)}
          onPauseCollection={() => handlePauseCollection().catch(console.error)}
          onResumeCollection={() => handleResumeCollection().catch(console.error)}
          onStopCollection={() => handleStopCollection().catch(console.error)}
          onDiscardCollection={() => handleDiscardCollection().catch(console.error)}
          activeCollection={activeCollection}
          ambientCalibrationDraft={ambientCalibrationDraft}
          onAmbientCalibrationDraftChange={(field, value) => setAmbientCalibrationDraft((current) => ({ ...current, [field]: value }))}
          onStartAmbientCalibration={() => handleStartAmbientCalibration().catch(console.error)}
          onStopAmbientCalibration={() => handleStopAmbientCalibration().catch(console.error)}
          onDiscardAmbientCalibration={() => handleDiscardAmbientCalibration().catch(console.error)}
          activeAmbientCalibration={activeAmbientCalibration}
          ambientCalibrationProfile={ambientCalibrationProfile}
          operatorMessage={operatorMessage}
        />
      )}
    />
  );
}
