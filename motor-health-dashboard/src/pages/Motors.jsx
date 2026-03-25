import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Plus, Cpu, Trash2 } from 'lucide-react';

export default function Motors() {
  const [motors, setMotors] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({ name: '', category: '', description: '' });

  const fetchMotors = async () => {
    try {
      const res = await api.get('/motors/');
      setMotors(res.data);
    } catch(err) { console.error(err); }
  };

  useEffect(() => { fetchMotors(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/motors/', formData);
      setIsAdding(false);
      setFormData({ name: '', category: '', description: '' });
      fetchMotors();
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/motors/${id}`);
      fetchMotors();
    } catch(err) { console.error(err); }
  };

  return (
    <div className="space-y-6 fade-in">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Motor Management</h1>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
        >
          <Plus className="-ml-1 mr-2 h-5 w-5" />
          Add Motor
        </button>
      </div>

      {isAdding && (
        <div className="bg-white shadow-sm rounded-lg border border-slate-200 p-6 mb-6">
          <h3 className="text-lg font-medium text-slate-900 mb-4">Register New Motor</h3>
          <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
            <div>
              <label className="block text-sm font-medium text-slate-700">Name</label>
              <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Category</label>
              <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="mt-1 block w-full bg-white border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                <option value="">Select a category</option>
                <option value="DC Motor">DC Motor</option>
                <option value="Stepper Motor">Stepper Motor</option>
                <option value="Induction Motor">Induction Motor</option>
                <option value="Servo Motor">Servo Motor</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Description</label>
              <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} rows={3} className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" />
            </div>
            <div className="flex justify-end space-x-3 mt-4">
              <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-300 rounded-md bg-white hover:bg-slate-50 transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 border border-transparent rounded-md shadow-sm hover:bg-indigo-700 transition-colors">Save</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {motors.length === 0 && !isAdding && (
          <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-lg border border-dashed border-slate-300">
            No motors added yet. Click "Add Motor" to begin.
          </div>
        )}
        {motors.map((motor) => (
          <div key={motor.id} className="bg-white overflow-hidden shadow-sm rounded-xl border border-slate-200 hover:shadow-md transition-shadow relative">
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0 bg-indigo-50 rounded-lg p-3">
                    <Cpu className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{motor.name}</h3>
                    <p className="text-sm font-medium text-indigo-600">{motor.category}</p>
                  </div>
                </div>
                <button onClick={() => handleDelete(motor.id)} className="text-slate-400 hover:text-red-500 transition-colors">
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
              <p className="text-slate-500 text-sm">{motor.description || "No description provided."}</p>
            </div>
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-100">
              <span className="text-xs text-slate-500 font-medium tracking-wide uppercase">ID: MTR-{motor.id.toString().padStart(4, '0')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
