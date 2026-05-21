import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function LiveTimeGraph({ title, accent, data }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">{title}</p>
        <p className="mt-1 text-sm text-slate-400">10 second moving window with buffered display updates.</p>
      </div>
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke="#14212f" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} stroke="#4b647b" minTickGap={24} />
            <YAxis stroke="#4b647b" />
            <Tooltip labelFormatter={(value) => new Date(value).toLocaleTimeString()} />
            <Line type="monotone" dataKey="value" stroke={accent} strokeWidth={2.2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
