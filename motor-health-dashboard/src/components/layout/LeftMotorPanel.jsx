import { Plus } from 'lucide-react';

import MotorCard from '../motor/MotorCard';
import MotorForm from '../motor/MotorForm';

export default function LeftMotorPanel({ motors, activeMotorId, onSelect, onEdit, onDelete, showForm, onToggleForm, motorForm, onMotorFormChange, onMotorSave, onMotorCancel }) {
  return (
    <aside className="border-b border-cyan-500/20 bg-slate-950/80 p-5 backdrop-blur xl:border-b-0 xl:border-r">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">Motor Library</p>
          <h1 className="mt-2 text-2xl font-bold text-white">USB Analysis Workstation</h1>
        </div>
        <button onClick={onToggleForm} className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 p-2 text-cyan-200 hover:bg-cyan-400/20">
          <Plus className="h-5 w-5" />
        </button>
      </div>
      <div className="space-y-3 overflow-y-auto pr-1">
        {motors.map((motor) => (
          <MotorCard key={motor.id} motor={motor} active={motor.id === activeMotorId} onSelect={onSelect} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
      {showForm ? (
        <MotorForm form={motorForm} onChange={onMotorFormChange} onSubmit={onMotorSave} onCancel={onMotorCancel} />
      ) : null}
    </aside>
  );
}
