import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Database, Cpu, HardDrive, Activity } from 'lucide-react';
import ChartCard from '../components/ChartCard';

export default function Dashboard() {
  const [stats, setStats] = useState({ motors: 0, datasets: 0, models: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [motors, datasets, models] = await Promise.all([
          api.get('/motors/'),
          api.get('/datasets/'),
          api.get('/models/')
        ]);
        setStats({
          motors: motors.data.length,
          datasets: datasets.data.length,
          models: models.data.length
        });
      } catch(err) {
        console.error("Failed to fetch statistics", err);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-6 fade-in">
      <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">System Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-5 hover:shadow-md transition-shadow">
          <div className="p-4 bg-indigo-50 rounded-xl text-indigo-600"><HardDrive className="h-7 w-7"/></div>
          <div><p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Motors Tracked</p><h2 className="text-3xl font-bold text-slate-800 mt-1">{stats.motors}</h2></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-5 hover:shadow-md transition-shadow">
          <div className="p-4 bg-emerald-50 rounded-xl text-emerald-600"><Database className="h-7 w-7"/></div>
          <div><p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Datasets</p><h2 className="text-3xl font-bold text-slate-800 mt-1">{stats.datasets}</h2></div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center space-x-5 hover:shadow-md transition-shadow">
          <div className="p-4 bg-purple-50 rounded-xl text-purple-600"><Cpu className="h-7 w-7"/></div>
          <div><p className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Models Trained</p><h2 className="text-3xl font-bold text-slate-800 mt-1">{stats.models}</h2></div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ChartCard title="System Activity">
           <div className="flex flex-col items-center justify-center text-slate-400 h-full w-full">
               <Activity className="h-12 w-12 mb-3 text-indigo-400 opacity-60 animate-pulse"/>
               <p className="font-medium">Real-time data stream will appear during monitoring.</p>
           </div>
        </ChartCard>
        <ChartCard title="Recent Alerts">
           <div className="flex flex-col items-center justify-center text-slate-400 h-full w-full">
               <p className="font-medium">No recent faults detected.</p>
           </div>
        </ChartCard>
      </div>
    </div>
  )
}
