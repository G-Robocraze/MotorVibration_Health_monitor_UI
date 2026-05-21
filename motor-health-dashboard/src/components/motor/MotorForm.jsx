import { Save } from 'lucide-react';

export default function MotorForm({ form, onChange, onSubmit, onCancel }) {
  return (
    <form onSubmit={onSubmit} className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/85 p-4">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">
        {form.id ? 'Edit Motor' : 'Add Motor'}
      </p>
      <div className="mt-4 space-y-3">
        <input required value={form.name} onChange={(event) => onChange('name', event.target.value)} placeholder="Motor Name" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" />
        <input required value={form.motor_type} onChange={(event) => onChange('motor_type', event.target.value)} placeholder="Motor Type" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" />
        <div className="grid grid-cols-2 gap-3">
          <input value={form.voltage} onChange={(event) => onChange('voltage', event.target.value)} placeholder="Voltage" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" />
          <input value={form.rated_rpm} onChange={(event) => onChange('rated_rpm', event.target.value)} placeholder="Rated RPM" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" />
        </div>
        <textarea rows={3} value={form.description} onChange={(event) => onChange('description', event.target.value)} placeholder="Description" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-400" />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400">
          <Save className="mr-2 inline h-4 w-4" />
          Save
        </button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:border-slate-500">
          Cancel
        </button>
      </div>
    </form>
  );
}
