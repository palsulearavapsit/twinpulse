import { ArrowUpRight, Check, CircleAlert, Clock3, Download, Plus, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import WorkOrderModal from '../components/WorkOrderModal'
import { useTwinStore } from '../store/useTwinStore'
import type { AlertStatus } from '../types/twin'
import { exportCsv } from '../utils/exportCsv'

type Filter = 'all' | AlertStatus
const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'acknowledged', label: 'Acknowledged' },
  { key: 'resolved', label: 'Resolved' },
]

const severityClass = {
  critical: 'border-rose-500/20 bg-rose-500/10 text-rose-300',
  warning: 'border-amber-500/20 bg-amber-500/10 text-amber-300',
}

const statusClass: Record<AlertStatus, string> = {
  open: 'text-rose-300',
  acknowledged: 'text-amber-300',
  resolved: 'text-emerald-300',
}

export default function AlertsPage() {
  const alerts = useTwinStore((state) => state.alerts)
  const updateAlertStatus = useTwinStore((state) => state.updateAlertStatus)
  const [filter, setFilter] = useState<Filter>('all')
  const [creating, setCreating] = useState(false)
  const visibleAlerts = useMemo(
    () => alerts.filter((alert) => filter === 'all' || alert.status === filter).sort((a, b) => {
      const severityOrder = { critical: 0, warning: 1 }
      return severityOrder[a.severity] - severityOrder[b.severity] || Date.parse(b.createdAt) - Date.parse(a.createdAt)
    }),
    [alerts, filter],
  )

  function exportAlerts() {
    exportCsv('twinpulse-alerts.csv',
      ['Alert ID', 'Machine ID', 'Machine', 'Component', 'Severity', 'Title', 'Root Cause', 'Recommended Action', 'Status', 'Created At'],
      alerts.map((alert) => [alert.id, alert.machineId, alert.machineName, alert.componentKey, alert.severity, alert.title, alert.rootCause, alert.recommendedAction, alert.status, alert.createdAt]),
    )
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">Maintenance intelligence</p><h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Alert center</h1><p className="mt-2 text-sm text-slate-400">Prioritized condition alerts with root cause and recommended next actions.</p></div>
        <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-rose-300">{alerts.filter((alert) => alert.severity === 'critical' && alert.status !== 'resolved').length} critical</span><span className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-amber-300">{alerts.filter((alert) => alert.severity === 'warning' && alert.status !== 'resolved').length} warning</span><button type="button" onClick={exportAlerts} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-slate-300 hover:border-cyan-500/30 hover:text-cyan-200"><Download size={13} /> Export CSV</button><button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 font-semibold text-slate-950 hover:bg-cyan-300"><Plus size={14} /> Create work order</button></div>
      </section>
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {filters.map(({ key, label }) => <button type="button" key={key} onClick={() => setFilter(key)} className={`rounded-lg px-3 py-2 text-xs transition ${filter === key ? 'bg-cyan-400/10 font-medium text-cyan-300' : 'text-slate-500 hover:bg-slate-900 hover:text-slate-200'}`}>{label}<span className="ml-2 text-[10px] opacity-60">{key === 'all' ? alerts.length : alerts.filter((alert) => alert.status === key).length}</span></button>)}
      </div>
      {visibleAlerts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 py-16 text-center"><CircleAlert className="mx-auto text-slate-600" size={25} /><p className="mt-3 text-sm text-slate-400">No {filter === 'all' ? '' : filter} alerts to show.</p></div>
      ) : (
        <div className="space-y-3">
          {visibleAlerts.map((alert) => (
            <article key={alert.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide ${severityClass[alert.severity]}`}>{alert.severity}</span><span className="flex items-center gap-1 text-[10px] text-slate-500"><Clock3 size={12} />{new Date(alert.createdAt).toLocaleString()}</span><span className={`text-[10px] font-medium capitalize ${statusClass[alert.status]}`}>{alert.status}</span></div>
                  <h2 className="mt-3 text-base font-semibold">{alert.title}</h2>
                  <p className="mt-1 text-xs text-slate-400">{alert.machineName} <span className="mx-1.5 text-slate-700">·</span><span className="capitalize">{alert.componentKey}</span></p>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Root cause</p><p className="mt-1.5 text-xs leading-5 text-slate-300">{alert.rootCause}</p></div>
                    <div className="rounded-xl border border-cyan-500/10 bg-cyan-950/10 p-3"><p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300"><Wrench size={12} /> Recommended action</p><p className="mt-1.5 text-xs leading-5 text-slate-300">{alert.recommendedAction}</p></div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 lg:w-44 lg:flex-col">
                  {alert.status === 'open' && <button type="button" onClick={() => updateAlertStatus(alert.id, 'acknowledged')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-[11px] text-slate-300 transition hover:border-amber-500/30 hover:text-amber-200"><Check size={14} /> Acknowledge</button>}
                  {alert.status !== 'resolved' && <button type="button" onClick={() => updateAlertStatus(alert.id, 'resolved')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-[11px] text-slate-300 transition hover:border-emerald-500/30 hover:text-emerald-200"><Check size={14} /> Mark resolved</button>}
                  {alert.status === 'resolved' && <button type="button" onClick={() => updateAlertStatus(alert.id, 'open')} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-[11px] text-slate-300 transition hover:border-rose-500/30 hover:text-rose-200"><CircleAlert size={14} /> Reopen</button>}
                  <Link to={`/twin/${alert.machineId}`} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-400/10 px-3 py-2 text-[11px] text-cyan-200 transition hover:bg-cyan-400/15">Inspect in 3D <ArrowUpRight size={14} /></Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {creating && <WorkOrderModal onClose={() => setCreating(false)} />}
    </div>
  )
}
