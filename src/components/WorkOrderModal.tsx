import { X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTwinStore } from '../store/useTwinStore'
import type { AlertSeverity, ComponentKey, MaintenanceAlert } from '../types/twin'

interface WorkOrderModalProps {
  onClose: () => void
  initialMachineId?: string
}

export default function WorkOrderModal({ onClose, initialMachineId }: WorkOrderModalProps) {
  const machines = useTwinStore((state) => state.machines)
  const addAlert = useTwinStore((state) => state.addAlert)
  const [machineId, setMachineId] = useState(initialMachineId ?? machines[0]?.id ?? '')
  const [componentKey, setComponentKey] = useState<ComponentKey>('bearing')
  const [severity, setSeverity] = useState<AlertSeverity>('warning')
  const [title, setTitle] = useState('')
  const [rootCause, setRootCause] = useState('')
  const [recommendedAction, setRecommendedAction] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const machine = machines.find((item) => item.id === machineId)
    if (!machine) {
      setError('Select a valid machine before saving this work order.')
      return
    }
    const alert: MaintenanceAlert = {
      id: `WO-${Date.now()}`,
      machineId,
      machineName: machine.name,
      componentKey,
      severity,
      title: title.trim(),
      rootCause: rootCause.trim(),
      recommendedAction: recommendedAction.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    }
    addAlert(alert)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section role="dialog" aria-modal="true" aria-labelledby="work-order-title" className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-widest text-cyan-300">Maintenance</p><h2 id="work-order-title" className="mt-1 text-lg font-semibold">Create work order</h2></div><button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white"><X size={17} /></button></div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-xs text-slate-400">Machine<select value={machineId} onChange={(event) => setMachineId(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100">{machines.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.location}</option>)}</select></label>
            <label className="space-y-1.5 text-xs text-slate-400">Component<select value={componentKey} onChange={(event) => setComponentKey(event.target.value as ComponentKey)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100">{(['spindle', 'motor', 'bearing', 'cooling'] as const).map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
            <label className="space-y-1.5 text-xs text-slate-400">Severity<select value={severity} onChange={(event) => setSeverity(event.target.value as AlertSeverity)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"><option value="warning">Warning</option><option value="critical">Critical</option></select></label>
          </div>
          <label className="block space-y-1.5 text-xs text-slate-400">Title<input required value={title} onChange={(event) => setTitle(event.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100" /></label>
          <label className="block space-y-1.5 text-xs text-slate-400">Root cause<textarea required rows={2} value={rootCause} onChange={(event) => setRootCause(event.target.value)} className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100" /></label>
          <label className="block space-y-1.5 text-xs text-slate-400">Recommended action<textarea required rows={2} value={recommendedAction} onChange={(event) => setRecommendedAction(event.target.value)} className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100" /></label>
          {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4"><button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-xs text-slate-400 hover:bg-slate-800">Cancel</button><button type="submit" className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300">Create work order</button></div>
        </form>
      </section>
    </div>
  )
}
