import { useEffect, useMemo, useRef, useState } from 'react';

function formatSeconds(value) {
  const total = Math.max(0, Math.floor(value));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function CollectionTimer({
  activeProcess,
  idleMessage,
  title,
  accentClassName = 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100',
  detailLines = [],
  onComplete,
}) {
  const [nowMs, setNowMs] = useState(Date.now());
  const completedRef = useRef(false);

  useEffect(() => {
    if (!activeProcess) {
      completedRef.current = false;
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [activeProcess]);

  const timing = useMemo(() => {
    if (!activeProcess?.started_at) {
      return { elapsedSec: 0, remainingSec: 0 };
    }
    const elapsedSec = Math.max(0, Math.floor((nowMs - activeProcess.started_at) / 1000));
    const remainingSec = Math.max(0, Number(activeProcess.duration_sec || 0) - elapsedSec);
    return { elapsedSec, remainingSec };
  }, [activeProcess, nowMs]);

  useEffect(() => {
    if (!activeProcess || activeProcess.state !== 'recording' || !onComplete) {
      return;
    }
    if (timing.remainingSec <= 0 && !completedRef.current) {
      completedRef.current = true;
      onComplete();
    }
  }, [activeProcess, onComplete, timing.remainingSec]);

  if (!activeProcess) {
    return <p className="text-sm text-slate-500">{idleMessage}</p>;
  }

  return (
    <div className={`rounded-2xl border p-3 text-sm ${accentClassName}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">{title}</p>
      <p className="mt-2 font-semibold">{activeProcess.condition_label || activeProcess.motor_name || 'Active Process'}</p>
      <p className="mt-2 text-slate-200">State: {activeProcess.state}</p>
      <p className="text-slate-200">Elapsed: {formatSeconds(timing.elapsedSec)}</p>
      <p className="text-slate-200">Remaining: {formatSeconds(timing.remainingSec)}</p>
      {detailLines.map(([label, value]) => (
        <p key={label} className="text-slate-300">{label}: {value}</p>
      ))}
    </div>
  );
}
