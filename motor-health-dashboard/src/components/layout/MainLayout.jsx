export default function MainLayout({ left, center, right }) {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.14),_transparent_28%),linear-gradient(180deg,#071018_0%,#03070c_100%)] text-slate-100">
      <div className="grid min-h-screen grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)_420px]">
        {left}
        {center}
        {right}
      </div>
    </div>
  );
}
