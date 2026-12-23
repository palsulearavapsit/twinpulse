import { Activity, AlertTriangle, ArrowUpRight, Clock3, Download, Gauge, Play, Pause, Search, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { exportCsv } from '../utils/exportCsv'
import { useAuthStore } from '../store/useAuthStore'
import { useTwinStore } from '../store/useTwinStore'
import type { MachineStatus } from '../types/twin'

type StatusFilter = 'all' | MachineStatus
type SortKey = 'health' | 'rul' | 'alerts'
const statusClass: Record<MachineStatus, string> = {
  healthy: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
  warning: 'border-amber-500/20 bg-amber-500/10 text-amber-300',
  critical: 'border-rose-500/20 bg-rose-500/10 text-rose-300',
}
const dotClass: Record<MachineStatus, string> = {
  healthy: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-rose-500',
}

function Kpi({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: typeof Activity; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <div className="flex items-start justify-between"><div><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-slate-100">{value}</p></div><span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}><Icon size={18} /></span></div>
      <p className="mt-3 text-[11px] text-slate-500">{detail}</p>
    </div>
  )
}

export default function OverviewPage() {
  const machines = useTwinStore((state) => state.machines)
  const alerts = useTwinStore((state) => state.alerts)
  const isPlaying = useTwinStore((state) => state.isPlaying)
  const togglePlay = useTwinStore((state) => state.togglePlay)
  const role = useAuthStore((state) => state.user?.role ?? 'Operator')
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortKey, setSortKey] = useState<SortKey>('health')
  const openAlerts = alerts.filter((alert) => alert.status === 'open')
  const avgHealth = Math.round(machines.reduce((total, machine) => total + machine.healthScore, 0) / machines.length)
  const downtimePrevented = Math.round(machines.reduce((total, machine) => total + machine.activeAlertsCount * 2.4, 0) * 10) / 10
  const urgentMachine = [...machines].sort((a, b) => a.healthScore - b.healthScore)[0]
  const visibleMachines = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return machines.filter((machine) => {
      const matchesQuery = !needle || [machine.id, machine.name, machine.type, machine.location].some((value) => value.toLowerCase().includes(needle))
      return matchesQuery && (statusFilter === 'all' || machine.status === statusFilter)
    }).sort((a, b) => sortKey === 'health' ? a.healthScore - b.healthScore : sortKey === 'rul' ? a.rulCycles - b.rulCycles : b.activeAlertsCount - a.activeAlertsCount)
  }, [machines, query, sortKey, statusFilter])

  function exportPlantReport() {
    exportCsv('twinpulse-plant-health.csv',
      ['Machine ID', 'Machine', 'Type', 'Location', 'Status', 'Health %', 'Failure Mode', 'RUL Cycles', 'RPM', 'Torque Nm', 'Process Temp K', 'Active Alerts'],
      machines.map((machine) => [machine.id, machine.name, machine.type, machine.location, machine.status, machine.healthScore, machine.failureMode, machine.rulCycles, machine.currentTelemetry.rpm, machine.currentTelemetry.torqueNm, machine.currentTelemetry.processTempK, machine.activeAlertsCount]),
    )
  }

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">Plant overview</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Asset health at a glance</h1><p className="mt-2 text-sm text-slate-400">Live condition monitoring across production bays A–D.</p></div>
        <button type="button" onClick={togglePlay} className={`inline-flex w-fit items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${isPlaying ? 'border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/15' : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/15'}`}>{isPlaying ? <Pause size={16} /> : <Play size={16} />}{isPlaying ? 'Pause live feed' : 'Play live feed'}<span className="ml-1 rounded bg-slate-950/60 px-1.5 py-0.5 text-[10px] text-slate-400">SIM</span></button>
      </section>

      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-cyan-500/15 bg-cyan-950/15 p-4 sm:flex-row sm:items-center sm:p-5">
        <div><p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-cyan-300">{role} insight</p>{role === 'Plant Manager' ? <p className="mt-1.5 text-sm text-slate-200">Estimated <strong className="text-emerald-300">{downtimePrevented.toFixed(1)} hours</strong> of downtime avoided · Plant OEE proxy <strong className="text-cyan-200">{Math.max(0, avgHealth - 5)}%</strong>.</p> : role === 'Maintenance Engineer' ? <p className="mt-1.5 text-sm text-slate-200"><strong className="text-rose-300">{openAlerts.length} open alerts</strong> require triage across active assets.</p> : <p className="mt-1.5 text-sm text-slate-200"><strong className="text-cyan-200">{machines.length} assets</strong> are reporting. Start with {urgentMachine?.name ?? 'the lowest-health asset'}.</p>}</div>
        {role === 'Maintenance Engineer' ? <Link to="/alerts" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/25 px-3 py-2 text-xs text-cyan-200 hover:bg-cyan-400/10">Review alerts <ArrowUpRight size={14} /></Link> : urgentMachine && <button type="button" onClick={() => navigate(`/twin/${urgentMachine.id}`)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-cyan-500/25 px-3 py-2 text-xs text-cyan-200 hover:bg-cyan-400/10">Inspect priority asset <ArrowUpRight size={14} /></button>}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Active Machines" value={`${machines.length}`} detail="All monitored assets reporting" icon={Activity} tone="bg-cyan-400/10 text-cyan-300" />
        <Kpi label="Open Critical / Warning Alerts" value={`${openAlerts.length}`} detail={`${openAlerts.filter((alert) => alert.severity === 'critical').length} critical · ${openAlerts.filter((alert) => alert.severity === 'warning').length} warning`} icon={AlertTriangle} tone="bg-amber-400/10 text-amber-300" />
        <Kpi label="Avg. Plant Health Score" value={`${avgHealth}%`} detail="Mean score across all active machines" icon={ShieldCheck} tone="bg-emerald-400/10 text-emerald-300" />
        <Kpi label="Estimated Downtime Prevented" value={`${downtimePrevented.toFixed(1)} hrs`} detail="Estimated from early maintenance signals" icon={Clock3} tone="bg-violet-400/10 text-violet-300" />
      </section>

      <section>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div><h2 className="text-lg font-semibold">Production assets</h2><p className="mt-1 text-xs text-slate-500">Select a machine to inspect its interactive digital twin.</p></div>
          <button type="button" onClick={exportPlantReport} className="inline-flex w-fit items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 transition hover:border-cyan-500/30 hover:text-cyan-200"><Download size={14} /> Export Plant CSV</button>
        </div>
        <div className="mb-4 flex flex-col gap-2 lg:flex-row">
          <label className="relative min-w-48 flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search machine, ID, type, or bay" className="w-full rounded-xl border border-slate-800 bg-slate-900/70 py-2.5 pl-9 pr-3 text-xs text-slate-100 outline-none focus:border-cyan-500/50" /></label>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900/60 p-1">{(['all', 'critical', 'warning', 'healthy'] as const).map((status) => <button type="button" key={status} onClick={() => setStatusFilter(status)} className={`rounded-lg px-3 py-2 text-[10px] capitalize transition ${statusFilter === status ? 'bg-cyan-400/10 text-cyan-200' : 'text-slate-500 hover:text-slate-200'}`}>{status === 'all' ? 'All' : status}</button>)}</div>
          <select aria-label="Sort machines" value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)} className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs text-slate-300 outline-none focus:border-cyan-500/50"><option value="health">Sort: Health score</option><option value="rul">Sort: RUL cycles</option><option value="alerts">Sort: Alerts</option></select>
        </div>
        {visibleMachines.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-800 py-12 text-center text-sm text-slate-500">No machines match the selected search and status.</div> : <div className="grid gap-4 lg:grid-cols-2">
          {visibleMachines.map((machine) => {
            const telemetry = machine.currentTelemetry
            return (
              <button type="button" key={machine.id} onClick={() => navigate(`/twin/${machine.id}`)} className="group rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-500/30 hover:bg-slate-900">
                <div className="flex items-start justify-between gap-4"><div className="flex items-start gap-3"><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${dotClass[machine.status]} ${machine.status === 'critical' ? 'animate-pulse' : ''}`} /><div><p className="text-[10px] uppercase tracking-wider text-slate-500">{machine.id}</p><h3 className="mt-0.5 font-semibold text-slate-100">{machine.name}</h3><p className="mt-1 text-xs text-slate-500">{machine.type} <span className="mx-1.5 text-slate-700">/</span> {machine.location}</p></div></div><span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusClass[machine.status]}`}>{machine.status}</span></div>
                <div className="mt-5 flex items-center justify-between"><div><p className="text-[11px] text-slate-500">Health score</p><p className="mt-1 text-2xl font-semibold">{Math.round(machine.healthScore)}<span className="text-base text-slate-500">%</span></p></div><p className="text-right text-xs text-slate-500"><span className="mb-1 block">Estimated RUL</span><span className="font-medium text-slate-200">{machine.rulCycles.toLocaleString()} cycles</span></p></div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800"><div className={`h-full rounded-full transition-all duration-500 ${machine.status === 'critical' ? 'bg-rose-500' : machine.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${machine.healthScore}%` }} /></div>
                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-800 pt-4"><div><p className="flex items-center gap-1 text-[10px] text-slate-500"><Gauge size={12} /> RPM</p><p className="mt-1 text-sm font-medium tabular-nums">{Math.round(telemetry.rpm).toLocaleString()}</p></div><div><p className="text-[10px] text-slate-500">Torque</p><p className="mt-1 text-sm font-medium tabular-nums">{telemetry.torqueNm.toFixed(1)} <span className="text-[10px] text-slate-500">Nm</span></p></div><div><p className="text-[10px] text-slate-500">Process temp</p><p className="mt-1 text-sm font-medium tabular-nums">{telemetry.processTempK.toFixed(1)} <span className="text-[10px] text-slate-500">K</span></p></div></div>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs"><span className="truncate text-slate-500">{machine.failureMode}</span><span className="inline-flex shrink-0 items-center gap-1 text-cyan-300 opacity-0 transition group-hover:opacity-100">Inspect twin <ArrowUpRight size={14} /></span></div>
              </button>
            )
          })}
        </div>}
      </section>
    </div>
  )
}
