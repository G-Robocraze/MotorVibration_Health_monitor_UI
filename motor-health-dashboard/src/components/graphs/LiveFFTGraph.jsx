import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function LiveFFTGraph({ title, accent, data }) {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="mb-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">{title}</p>
        <p className="mt-1 text-sm text-slate-400">Frequency-domain view of the latest buffered window.</p>
      </div>
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <CartesianGrid stroke="#14212f" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="frequency" stroke="#4b647b" minTickGap={24} />
            <YAxis stroke="#4b647b" />
            <Tooltip />
            <Area type="monotone" dataKey="magnitude" stroke={accent} fill={accent} fillOpacity={0.25} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
