export default function SerialConsole({ entries }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Incoming Data Console</p>
          <p className="mt-1 text-sm text-slate-400">Raw packets, device responses, feature summaries, and warnings.</p>
        </div>
        <div className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300">{entries.length} lines</div>
      </div>
      <div className="h-[320px] overflow-y-auto rounded-2xl border border-slate-800 bg-[#02050a] p-3 font-mono text-xs leading-5">
        {entries.length === 0 ? (
          <p className="text-slate-500">Waiting for USB packets and serial responses.</p>
        ) : entries.map((entry, index) => (
          <div key={`${entry.timestamp}-${index}`} className="mb-2 rounded-xl border border-slate-900 bg-slate-950/80 p-3">
            <div className="flex items-center justify-between gap-3 text-slate-400">
              <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
              <span>{entry.level}</span>
            </div>
            <p className="mt-1 text-cyan-200">{entry.message}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
