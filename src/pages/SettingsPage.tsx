import { Activity, Check, Database, RotateCcw, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabase'
import { useTwinStore } from '../store/useTwinStore'

export default function SettingsPage() {
  const isPlaying = useTwinStore((state) => state.isPlaying)
  const playbackSpeed = useTwinStore((state) => state.playbackSpeed)
  const togglePlay = useTwinStore((state) => state.togglePlay)
  const setPlaybackSpeed = useTwinStore((state) => state.setPlaybackSpeed)
  const resetDemoData = useTwinStore((state) => state.resetDemoData)
  const [confirmReset, setConfirmReset] = useState(false)
  const [didReset, setDidReset] = useState(false)

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true)
      setDidReset(false)
      return
    }
    resetDemoData()
    setConfirmReset(false)
    setDidReset(true)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">Workspace configuration</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Settings &amp; data source</h1><p className="mt-2 text-sm text-slate-400">Review data readiness and configure the local telemetry replay.</p></section>
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="flex items-start gap-4"><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${isSupabaseConfigured ? 'bg-emerald-500/10 text-emerald-300' : 'bg-cyan-400/10 text-cyan-300'}`}><Database size={20} /></span><div className="flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">Backend readiness</h2><span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase ${isSupabaseConfigured ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-cyan-500/20 bg-cyan-500/10 text-cyan-200'}`}>{isSupabaseConfigured ? 'Supabase configured' : 'Simulation active'}</span></div><p className="mt-2 text-xs leading-5 text-slate-400">{isSupabaseConfigured ? 'Supabase credentials are present. Authentication can use the configured Supabase project; plant telemetry remains locally simulated.' : 'Simulated AI4I-2020 Stream (Active). Supabase environment keys are absent, so the app stays fully usable offline.'}</p><div className="mt-4 flex flex-wrap gap-2 text-[10px]"><span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-2 text-slate-400"><span className={`h-1.5 w-1.5 rounded-full ${isSupabaseConfigured ? 'bg-emerald-400' : 'bg-slate-600'}`} /> VITE_SUPABASE_URL</span><span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-2 text-slate-400"><span className={`h-1.5 w-1.5 rounded-full ${isSupabaseConfigured ? 'bg-emerald-400' : 'bg-slate-600'}`} /> VITE_SUPABASE_ANON_KEY</span></div></div></div>
      </section>
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10 text-violet-300"><Activity size={18} /></span><div><h2 className="font-semibold">Simulation controls</h2><p className="mt-1 text-xs text-slate-500">Shared telemetry replay runs across all protected pages.</p></div></div>
        <div className="mt-5 divide-y divide-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm text-slate-200">Live telemetry replay</p><p className="mt-1 text-[10px] text-slate-500">{isPlaying ? 'Replay is currently running.' : 'Replay is paused.'}</p></div><button type="button" onClick={togglePlay} className={`rounded-lg border px-3 py-2 text-xs ${isPlaying ? 'border-amber-500/25 text-amber-200' : 'border-cyan-500/25 text-cyan-200'}`}>{isPlaying ? 'Pause replay' : 'Start replay'}</button></div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm text-slate-200">Default playback speed</p><p className="mt-1 text-[10px] text-slate-500">Current telemetry interval is scaled by this multiplier.</p></div><div className="flex rounded-lg border border-slate-800 bg-slate-950 p-1">{([1, 2, 4] as const).map((speed) => <button type="button" key={speed} onClick={() => setPlaybackSpeed(speed)} className={`rounded-md px-3 py-1.5 text-xs ${playbackSpeed === speed ? 'bg-cyan-400/15 text-cyan-200' : 'text-slate-500 hover:text-white'}`}>{speed}x</button>)}</div></div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm text-slate-200">Reset demo data</p><p className="mt-1 text-[10px] text-slate-500">Restore the seeded machines and maintenance alerts before another demo.</p></div><div className="flex items-center gap-2">{didReset && <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300"><Check size={12} /> Reset complete</span>}{confirmReset && <span className="text-[10px] text-amber-200">Confirm reset?</span>}<button type="button" onClick={handleReset} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 px-3 py-2 text-xs text-rose-200 hover:bg-rose-500/10"><RotateCcw size={13} />{confirmReset ? 'Confirm' : 'Reset data'}</button>{confirmReset && <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg px-2 py-2 text-xs text-slate-500 hover:text-white">Cancel</button>}</div></div>
        </div>
      </section>
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-300"><ShieldCheck size={18} /></span><div><h2 className="font-semibold">About TwinPulse XR</h2><p className="mt-1 text-xs text-slate-500">IND-02 · Realms 2.0 National XR Hackathon</p></div></div><p className="mt-4 max-w-2xl text-xs leading-6 text-slate-400">TwinPulse XR is a browser-based industrial digital twin and predictive-maintenance demo. React and Zustand manage simulated AI4I-style telemetry, React Three Fiber renders procedural machine assemblies, and Recharts presents trends. Supabase authentication is optional and environment-gated; the UI has no mandatory backend dependency.</p></section>
    </div>
  )
}
