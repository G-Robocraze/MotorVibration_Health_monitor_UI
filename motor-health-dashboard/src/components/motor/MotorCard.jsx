import { Activity, Cpu, Trash2 } from 'lucide-react';

export default function MotorCard({ motor, active, onSelect, onEdit, onDelete }) {
  return (
    <button
      onClick={() => onSelect(motor.id)}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        active
          ? 'border-cyan-400 bg-cyan-400/12 shadow-[0_0_0_1px_rgba(34,211,238,0.25)]'
          : 'border-slate-800 bg-slate-900/70 hover:border-cyan-500/40 hover:bg-slate-900'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-white">{motor.name}</h3>
          <p className="mt-1 text-sm text-slate-400">{motor.motor_type}</p>
          <p className="mt-1 text-xs text-slate-500">{motor.voltage || 'Voltage N/A'} | {motor.rated_rpm ? `${motor.rated_rpm} RPM` : 'RPM N/A'}</p>
        </div>
        <Cpu className="h-5 w-5 text-cyan-300" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-300">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
          <p className="text-slate-500">Health</p>
          <p className="mt-1 font-semibold text-white">{motor.latest_health_score?.toFixed?.(1) ?? '--'}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
          <p className="text-slate-500">Prediction</p>
          <p className="mt-1 font-semibold text-white">{motor.latest_prediction || '--'}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
          <p className="text-slate-500">Datasets</p>
          <p className="mt-1 font-semibold text-white">{motor.dataset_count}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
          <p className="text-slate-500">Model</p>
          <p className="mt-1 font-semibold text-white">{motor.model_status}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-emerald-300">
          <Activity className="h-3.5 w-3.5" />
          <span>{motor.latest_prediction ? 'Monitored' : 'Ready for setup'}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={(event) => {
              event.stopPropagation();
              onEdit(motor);
            }}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-300 hover:border-cyan-500/50"
          >
            Edit
          </button>
          <button
            onClick={(event) => {
              event.stopPropagation();
              onDelete(motor.id);
            }}
            className="rounded-lg border border-red-500/30 px-3 py-1.5 text-red-200 hover:bg-red-500/10"
          >
            <Trash2 className="inline h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </button>
  );
}
