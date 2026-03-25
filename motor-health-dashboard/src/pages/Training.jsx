import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Cpu, Settings, Play } from 'lucide-react';

export default function Training() {
  const [models, setModels] = useState([]);
  const [motors, setMotors] = useState([]);
  const [isTraining, setIsTraining] = useState(false);
  const [formData, setFormData] = useState({
    name: 'My New Model',
    motor_id: '',
    model_type: 'RandomForest',
    task_type: 'Classification'
  });

  const fetchData = async () => {
    try {
      const [modRes, motorsRes] = await Promise.all([
        api.get('/models/'),
        api.get('/motors/')
      ]);
      setModels(modRes.data);
      setMotors(motorsRes.data);
      if (motorsRes.data.length > 0 && !formData.motor_id) {
        setFormData(prev => ({...prev, motor_id: motorsRes.data[0].id}));
      }
    } catch(err) { console.error(err); }
  };

  useEffect(() => { 
    fetchData(); 
    const interval = setInterval(() => { fetchData() }, 5000); // Polling for status updates
    return () => clearInterval(interval);
  }, []);

  const handleTrain = async (e) => {
    e.preventDefault();
    if (!formData.motor_id) return;
    setIsTraining(true);
    try {
      await api.post('/models/train', formData);
      setFormData(prev => ({...prev, name: 'Model ' + Math.floor(Math.random()*100)}));
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to start training.");
    } finally {
      setIsTraining(false);
    }
  };

  return (
    <div className="space-y-6 fade-in">
      <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Model Training</h1>
      
      <div className="bg-white shadow-sm rounded-xl border border-slate-200 p-6 flex flex-col md:flex-row gap-8">
        <div className="md:w-1/3 border-r border-slate-200 pr-0 md:pr-8">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <Settings className="mr-2 h-5 w-5 text-indigo-500" /> New Configuration
          </h3>
          <form onSubmit={handleTrain} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Model Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="block w-full border border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Target Motor</label>
              <select required value={formData.motor_id} onChange={e => setFormData({...formData, motor_id: e.target.value})} className="block w-full border border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                {motors.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Task Type</label>
              <select value={formData.task_type} onChange={e => {
                const tt = e.target.value;
                setFormData({...formData, task_type: tt, model_type: tt === 'Classification' ? 'RandomForest' : 'IsolationForest'});
              }} className="block w-full border border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                <option value="Classification">Classification (Multi-class)</option>
                <option value="Anomaly Detection">Anomaly Detection (One-class)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Algorithm</label>
              <select value={formData.model_type} onChange={e => setFormData({...formData, model_type: e.target.value})} className="block w-full border border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                {formData.task_type === 'Classification' ? (
                  <>
                    <option value="RandomForest">Random Forest</option>
                    <option value="SVM">Support Vector Machine (SVM)</option>
                  </>
                ) : (
                  <>
                    <option value="IsolationForest">Isolation Forest</option>
                    <option value="OneClassSVM">One-Class SVM</option>
                  </>
                )}
              </select>
            </div>
            <button type="submit" disabled={isTraining || motors.length === 0} className="w-full flex justify-center items-center py-2 px-4 shadow-sm text-sm font-bold rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors mt-2">
              <Play className="mr-2 h-4 w-4" /> {isTraining ? 'Starting...' : 'Start Training'}
            </button>
          </form>
        </div>
        
        <div className="md:w-2/3">
          <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
            <Cpu className="mr-2 h-5 w-5 text-indigo-500" /> Trained Models
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {models.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-500 border border-dashed border-slate-300 rounded-xl">
                No models trained yet.
              </div>
            ) : models.map(m => (
              <div key={m.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${m.status === 'Ready' ? 'bg-emerald-100 text-emerald-800' : m.status === 'Training' ? 'bg-blue-100 text-blue-800 animate-pulse' : 'bg-red-100 text-red-800'}`}>
                    {m.status}
                  </span>
                </div>
                <h4 className="text-md font-bold text-slate-900 w-3/4 truncate pr-2">{m.name.split(" | ")[0]}</h4>
                <div className="mt-3 space-y-1">
                  <p className="text-xs text-slate-600 flex justify-between"><span>Type:</span> <span className="font-semibold">{m.task_type}</span></p>
                  <p className="text-xs text-slate-600 flex justify-between"><span>Algorithm:</span> <span className="font-semibold">{m.model_type}</span></p>
                  <p className="text-xs text-slate-600 flex justify-between"><span>Target Motor:</span> <span className="font-semibold">ID {m.motor_id}</span></p>
                  <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between items-center">
                    <span className="text-xs text-slate-500">Accuracy</span>
                    <span className="text-sm font-bold text-indigo-600">
                      {m.accuracy !== null ? (m.accuracy * 100).toFixed(1) + '%' : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
