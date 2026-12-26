export default function Loading() {
  return (
    <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center bg-[#061126]/85 px-6 text-center text-white backdrop-blur-md">
      <div className="mb-4 flex h-16 w-16 animate-pulse items-center justify-center overflow-hidden rounded-2xl border border-sky-400/35 bg-slate-900 shadow-lg shadow-sky-500/20">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/weatherwise360-logo.svg"
          alt="WEATHERWISE 360"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="text-base font-black tracking-[0.14em] text-white">
        WEATHERWISE <span className="text-sky-400">360</span>
      </div>
      <div className="mt-1.5 text-[11px] tracking-[0.2em] text-slate-400">
        LOADING LIVE TELEMETRY...
      </div>
      <div className="mt-5 h-1 w-36 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-sky-400 to-amber-300" />
      </div>
    </div>
  );
}
