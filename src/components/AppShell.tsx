import { Activity, Bell, Boxes, LogOut, Pause, Play, Settings } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore'
import { useTwinStore } from '../store/useTwinStore'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-cyan-400/10 text-cyan-300' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'}`

export default function AppShell() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const isPlaying = useTwinStore((state) => state.isPlaying)
  const playbackSpeed = useTwinStore((state) => state.playbackSpeed)
  const tickTelemetry = useTwinStore((state) => state.tickTelemetry)
  const togglePlay = useTwinStore((state) => state.togglePlay)
  const openAlerts = useTwinStore((state) => state.alerts.filter((alert) => alert.status === 'open').length)
  const navigate = useNavigate()

  useEffect(() => {
    if (!isPlaying) return
    const timer = window.setInterval(tickTelemetry, 1600 / playbackSpeed)
    return () => window.clearInterval(timer)
  }, [isPlaying, playbackSpeed, tickTelemetry])

  function handleSignOut() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <NavLink to="/overview" className="flex shrink-0 items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Activity size={20} /></span>
            <span className="text-sm font-bold tracking-tight sm:text-base">TwinPulse <span className="text-cyan-300">XR</span></span>
          </NavLink>
          <div className="hidden items-center gap-1 md:flex">
            <NavLink to="/overview" className={navClass}><Boxes size={16} /> Overview</NavLink>
            <NavLink to="/alerts" className={navClass}><Bell size={16} /> Alerts {openAlerts > 0 && <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] text-rose-300">{openAlerts}</span>}</NavLink>
            <NavLink to="/settings" className={navClass}><Settings size={16} /> Settings</NavLink>
          </div>
          <div className="flex items-center gap-3">
            <span className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${isPlaying ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300' : 'border-slate-700 bg-slate-900 text-slate-400'}`}><span className={`h-1.5 w-1.5 rounded-full ${isPlaying ? 'animate-pulse bg-emerald-400' : 'bg-slate-500'}`} />{isPlaying ? 'LIVE' : 'PAUSED'}</span>
            <button type="button" onClick={togglePlay} className="hidden items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 py-2 text-[10px] text-slate-300 transition hover:border-cyan-500/30 sm:inline-flex">{isPlaying ? <Pause size={13} /> : <Play size={13} />}{isPlaying ? 'Pause' : 'Play'}</button>
            <div className="hidden text-right lg:block"><p className="max-w-40 truncate text-xs text-slate-300">{user?.email}</p><p className={`text-[10px] ${user?.role === 'Plant Manager' ? 'text-violet-300' : user?.role === 'Maintenance Engineer' ? 'text-amber-300' : 'text-cyan-300'}`}>{user?.role}</p></div>
            <button type="button" onClick={handleSignOut} title="Sign out" className="inline-flex items-center gap-2 rounded-lg border border-slate-800 px-3 py-2 text-xs text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"><LogOut size={15} /><span className="hidden sm:inline">Sign out</span></button>
          </div>
        </div>
        <nav className="flex gap-2 border-t border-slate-900 px-4 py-2 md:hidden">
          <NavLink to="/overview" className={navClass}><Boxes size={15} /> Overview</NavLink>
          <NavLink to="/alerts" className={navClass}><Bell size={15} /> Alerts {openAlerts > 0 && <span className="rounded-full bg-rose-500/15 px-1.5 text-[9px] text-rose-300">{openAlerts}</span>}</NavLink>
          <NavLink to="/settings" className={navClass}><Settings size={15} /> Settings</NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8"><Outlet /></main>
    </div>
  )
}
