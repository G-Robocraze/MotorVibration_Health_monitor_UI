export default function DeviceStatusCard({ status }) {
  const items = [
    ['COM Port', status.port || '--'],
    ['Baud Rate', status.baud_rate || '--'],
    ['Connection', status.connection_status || '--'],
    ['Packet Rate', `${status.packet_rate || 0} Hz`],
    ['Configured Rate', status.configured_rate_hz ? `${status.configured_rate_hz} Hz` : '--'],
    ['Dropped', status.dropped_packets || 0],
    ['Stream Mode', status.stream_mode || '--'],
    ['Streaming', status.streaming_enabled ? 'Yes' : 'No'],
    ['Firmware', status.firmware_version || '--'],
    ['IMU', status.imu_status || '--'],
    ['Mic', status.microphone_status || '--'],
    ['Last Seq', status.last_seq ?? '--'],
  ];

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">USB Connection Status</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">{label}</p>
            <p className="mt-2 font-semibold text-white">{value}</p>
          </div>
        ))}
      </div>
      {status.last_error ? (
        <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-100">
          {status.last_error}
        </div>
      ) : null}
    </section>
  );
}
