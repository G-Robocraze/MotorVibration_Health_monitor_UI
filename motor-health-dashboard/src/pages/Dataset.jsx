import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Upload, Database, FileText, FileAudio } from 'lucide-react';

export default function Dataset() {
  const [datasets, setDatasets] = useState([]);
  const [motors, setMotors] = useState([]);
  const [formData, setFormData] = useState({ motor_id: '', label: 'Normal', file: null });
  const [isUploading, setIsUploading] = useState(false);

  const fetchData = async () => {
    try {
      const [dsRes, motorsRes] = await Promise.all([
        api.get('/datasets/'),
        api.get('/motors/')
      ]);
      setDatasets(dsRes.data);
      setMotors(motorsRes.data);
      if (motorsRes.data.length > 0 && !formData.motor_id) {
          setFormData(prev => ({...prev, motor_id: motorsRes.data[0].id}));
      }
    } catch(err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!formData.file || !formData.motor_id) return;
    
    setIsUploading(true);
    const data = new FormData();
    data.append('motor_id', formData.motor_id);
    data.append('label', formData.label);
    data.append('file', formData.file);

    try {
      await api.post('/datasets/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFormData(prev => ({...prev, file: null}));
      // clear file input via ref or just reset state
      document.getElementById('fileUpload').value = null;
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Failed to upload dataset. Make sure it's CSV or WAV.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6 fade-in">
      <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dataset Management</h1>
      
      <div className="bg-white shadow-sm rounded-xl border border-slate-200 p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
          <Upload className="mr-2 h-5 w-5 text-indigo-500" /> Upload New Dataset
        </h3>
        {motors.length === 0 ? (
          <div className="text-amber-600 bg-amber-50 p-4 rounded-md text-sm font-medium">Please add a Motor first before uploading datasets.</div>
        ) : (
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Target Motor</label>
              <select required value={formData.motor_id} onChange={e => setFormData({...formData, motor_id: e.target.value})} className="block w-full border border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                {motors.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Health Label</label>
              <select value={formData.label} onChange={e => setFormData({...formData, label: e.target.value})} className="block w-full border border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                <option value="Normal">Normal</option>
                <option value="Bearing Fault">Bearing Fault</option>
                <option value="Misaligned">Misaligned</option>
                <option value="Loose">Loose</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">File (CSV/WAV)</label>
              <input id="fileUpload" type="file" accept=".csv,.wav" required onChange={e => setFormData({...formData, file: e.target.files[0]})} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
            </div>
            <div>
              <button type="submit" disabled={isUploading} className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors">
                {isUploading ? 'Uploading...' : 'Upload Data'}
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="bg-white shadow-sm rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
          <h3 className="text-lg font-bold text-slate-800 flex items-center">
            <Database className="mr-2 h-5 w-5 text-indigo-500" /> Uploaded Datasets
          </h3>
          <span className="text-sm text-slate-500 font-medium">{datasets.length} files total</span>
        </div>
        <div className="divide-y divide-slate-200">
          {datasets.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">No datasets uploaded yet.</div>
          ) : (
            <ul className="divide-y divide-slate-200 max-h-96 overflow-y-auto">
              {datasets.map(ds => {
                const motor = motors.find(m => m.id === ds.motor_id);
                const isNormal = ds.label.toLowerCase() === 'normal';
                return (
                  <li key={ds.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`p-2 rounded-lg ${ds.file_type === 'csv' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                        {ds.file_type === 'csv' ? <FileText className="h-6 w-6"/> : <FileAudio className="h-6 w-6" />}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{ds.filename}</p>
                        <p className="text-xs text-slate-500 mt-1">Motor: <span className="font-medium text-slate-700">{motor ? motor.name : `ID ${ds.motor_id}`}</span></p>
                      </div>
                    </div>
                    <div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${isNormal ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {ds.label}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
