import React, { useState, useEffect } from 'react';
import { Activity, AlertTriangle, ShieldCheck, PlayCircle, PauseCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import ChartCard from '../components/ChartCard';

export default function Monitoring() {
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [data, setData] = useState(Array.from({length: 50}, (_, i) => ({ time: i, amplitude: 0 })));
  const [status, setStatus] = useState("Healthy"); // Healthy, Warning, Fault
  const [tick, setTick] = useState(50);
  
  // Simulation loop
  useEffect(() => {
    let interval;
    if (isMonitoring) {
      interval = setInterval(() => {
        setTick(t => t + 1);
        setData(prevData => {
          const newData = [...prevData.slice(1)];
          // Base signal 50Hz + noise
          let newAmp = 0.5 * Math.sin(tick * 0.2) + (Math.random() - 0.5) * 0.1;
          
          // Introduce random faults based on simulation
          if (Math.random() > 0.98) {
            newAmp += 2.0 * (Math.random() > 0.5 ? 1 : -1); // Spikes
            if (status !== "Fault") setStatus("Fault");
          } else if (Math.random() > 0.90) {
            newAmp += 0.8 * Math.sin(tick * 0.6); // Harmonics
            if (status === "Healthy") setStatus("Warning");
          } else {
            if (Math.random() > 0.95 && status !== "Healthy") setStatus("Healthy");
          }
          
          newData.push({ time: tick, amplitude: newAmp });
          return newData;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isMonitoring, tick, status]);

  const toggleMonitoring = () => {
    setIsMonitoring(!isMonitoring);
    if (!isMonitoring) setStatus("Healthy");
  };

  return (
    <div className="space-y-6 fade-in">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Live Monitoring</h1>
        <button 
          onClick={toggleMonitoring}
          className={`inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-bold rounded-lg text-white transition-colors ${isMonitoring ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
        >
          {isMonitoring ? <PauseCircle className="-ml-1 mr-2 h-5 w-5" /> : <PlayCircle className="-ml-1 mr-2 h-5 w-5" />}
          {isMonitoring ? 'Stop Monitoring' : 'Start Simulation'}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`md:col-span-1 bg-white p-6 rounded-2xl shadow-sm border ${status === 'Fault' ? 'border-red-300 bg-red-50' : status === 'Warning' ? 'border-amber-300 bg-amber-50' : 'border-emerald-300 bg-emerald-50'} flex flex-col justify-center items-center h-48 transition-colors duration-300`}>
          {status === 'Healthy' && <ShieldCheck className="h-16 w-16 text-emerald-500 mb-3" />}
          {status === 'Warning' && <AlertTriangle className="h-16 w-16 text-amber-500 mb-3" />}
          {status === 'Fault' && <Activity className="h-16 w-16 text-red-500 mb-3 animate-bounce" />}
          <h2 className={`text-2xl font-bold uppercase tracking-widest ${status === 'Fault' ? 'text-red-700' : status === 'Warning' ? 'text-amber-700' : 'text-emerald-700'}`}>
            {status}
          </h2>
          <p className={`text-sm mt-1 font-medium ${status === 'Fault' ? 'text-red-600' : status === 'Warning' ? 'text-amber-600' : 'text-emerald-600'}`}>
            {status === 'Fault' ? 'Anomaly Detected in Stream' : status === 'Warning' ? 'Irregular Patterns Found' : 'Motor Operating Normally'}
          </p>
        </div>
        
        <div className="md:col-span-2">
          <ChartCard title="Real-Time Vibration Amplitude">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="time" hide />
                <YAxis domain={[-3, 3]} stroke="#94A3B8" />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ display: 'none' }}
                />
                <Line type="monotone" dataKey="amplitude" stroke={status === 'Fault' ? '#EF4444' : status === 'Warning' ? '#F59E0B' : '#6366F1'} strokeWidth={3} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
