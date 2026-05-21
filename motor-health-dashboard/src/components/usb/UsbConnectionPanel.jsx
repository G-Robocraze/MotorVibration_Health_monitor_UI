import { RefreshCw } from 'lucide-react';

export default function UsbConnectionPanel({
  usbDraft,
  ports,
  status,
  onDraftChange,
  onScan,
  onConnect,
  onDisconnect,
  onCommand,
}) {
  const commands = [
    ['START', 'Start Stream'],
    ['STOP', 'Stop Stream'],
    ['STATUS', 'Request Status'],
    ['RESET_SEQ', 'Reset Seq'],
    ['RATE 100', 'Rate 100 Hz'],
    ['RATE 200', 'Rate 200 Hz'],
    ['RATE 500', 'Rate 500 Hz'],
  ];

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">ESP32 USB Controls</p>
          <p className="mt-1 text-sm text-slate-400">Protocol matched to the current ESP32 firmware: CSV stream, START/STOP, RATE, STATUS, RESET_SEQ.</p>
        </div>
        <button onClick={onScan} className="rounded-xl border border-slate-700 p-2 text-slate-200 hover:border-cyan-500/50">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <select value={usbDraft.port} onChange={(event) => onDraftChange('port', event.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400">
          <option value="">Select COM port</option>
          {ports.map((port) => <option key={port} value={port}>{port}</option>)}
        </select>
        <input type="number" min="9600" step="100" value={usbDraft.baudRate} onChange={(event) => onDraftChange('baudRate', event.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400" />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-3 text-xs text-slate-500">
        <p>Recommended default port: COM11</p>
        <p>Recommended high-rate baud: 921600</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={onConnect} className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950">Connect</button>
        <button onClick={onDisconnect} className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-slate-950">Disconnect</button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {commands.map(([command, label]) => (
          <button key={command} onClick={() => onCommand(command)} disabled={status.connection_status !== 'Connected'} className="rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-200 disabled:opacity-50">
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
