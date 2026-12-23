import { ArrowLeft, Bot, Box, Camera, ChevronDown, ClipboardPlus, Flame, Play, RotateCcw, Pause, Thermometer, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import MachineTwin3D from '../components/MachineTwin3D'
import RootCauseAssistant from '../components/RootCauseAssistant'
import WorkOrderModal from '../components/WorkOrderModal'
import { useTwinStore, computeRiskMetrics } from '../store/useTwinStore'
import type { ComponentKey, MachineStatus, WhatIfOverrides } from '../types/twin'

const componentOrder: ComponentKey[] = ['spindle', 'motor', 'bearing', 'cooling']
const statusClass: Record<MachineStatus, string> = {
  healthy: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
  warning: 'border-amber-500/20 bg-amber-500/10 text-amber-300',
  critical: 'border-rose-500/20 bg-rose-500/10 text-rose-300',
}
const statusDot: Record<MachineStatus, string> = {
  healthy: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-rose-500',
}
const componentNames: Record<ComponentKey, string> = {
  spindle: 'Spindle',
  motor: 'Motor',
  bearing: 'Bearing',
  cooling: 'Cooling',
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between text-xs"><span className="text-slate-400">{label}</span><span className="font-medium tabular-nums text-slate-100">{Number.isInteger(value) ? value : value.toFixed(1)}{unit}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-cyan-400" />
      <span className="mt-1 flex justify-between text-[9px] text-slate-600"><span>{min}{unit}</span><span>{max}{unit}</span></span>
    </label>
  )
}

export default function TwinDetailPage() {
  const { machineId } = useParams()
  const machine = useTwinStore((state) => state.machines.find((item) => item.id === machineId))
  const isPlaying = useTwinStore((state) => state.isPlaying)
  const playbackSpeed = useTwinStore((state) => state.playbackSpeed)
  const whatIf = useTwinStore((state) => state.whatIf)
  const togglePlay = useTwinStore((state) => state.togglePlay)
  const setPlaybackSpeed = useTwinStore((state) => state.setPlaybackSpeed)
  const updateWhatIf = useTwinStore((state) => state.updateWhatIf)
  const resetWhatIf = useTwinStore((state) => state.resetWhatIf)
  const setSelectedMachineId = useTwinStore((state) => state.setSelectedMachineId)
  const [selectedComponent, setSelectedComponent] = useState<ComponentKey | null>(null)
  const [exploded, setExploded] = useState(false)
  const [heatmapMode, setHeatmapMode] = useState(false)
  const [resetCameraSignal, setResetCameraSignal] = useState(0)
  const [showAssistant, setShowAssistant] = useState(false)
  const [showWorkOrder, setShowWorkOrder] = useState(false)
  useEffect(() => {
    if (machineId) setSelectedMachineId(machineId)
  }, [machineId, setSelectedMachineId])

  if (!machine) return <Navigate to="/overview" replace />

  const telemetry = machine.currentTelemetry
  const metrics = computeRiskMetrics(telemetry, whatIf)
  const activeComponentKey = selectedComponent ?? (machine.status === 'critical' ? 'bearing' : 'spindle')
  const selectedComponentInfo = machine.components[activeComponentKey]
  const scenarioComponents = Object.fromEntries(componentOrder.map((key) => {
    const score = metrics.componentHealth[key]
    const status: MachineStatus = score < 55 ? 'critical' : score < 78 ? 'warning' : 'healthy'
    const tempShift = (telemetry.processTempK - 305) * 0.18 + (whatIf.ambientTempOffset ?? 0) * 0.7 - ((whatIf.coolingRate ?? 50) - 50) * 0.04
    return [key, { ...machine.components[key], score, status, tempC: Math.max(20, machine.components[key].tempC + tempShift) }]
  })) as typeof machine.components

  const chartData = machine.history.map((point) => ({
    ...point,
    time: new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  }))
  const override = (key: keyof WhatIfOverrides, fallback: number) => whatIf[key] ?? fallback
  const setOverride = (key: keyof WhatIfOverrides) => (value: number) => updateWhatIf({ [key]: value })

  return (
    <div className="space-y-5">
      <section className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <Link to="/overview" className="mb-3 inline-flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-cyan-300"><ArrowLeft size={14} /> Back to overview</Link>
          <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight">{machine.name}</h1><span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase ${statusClass[machine.status]}`}>{machine.status}</span></div>
          <p className="mt-1.5 text-xs text-slate-500">{machine.id} <span className="mx-1.5 text-slate-700">·</span>{machine.type}<span className="mx-1.5 text-slate-700">·</span>{machine.location}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {machine.status !== 'healthy' && <button type="button" onClick={() => setShowWorkOrder(true)} className="inline-flex items-center gap-2 rounded-lg border border-amber-500/25 px-3 py-2 text-xs text-amber-200 hover:bg-amber-500/10"><ClipboardPlus size={14} /> Create work order</button>}
          <button type="button" onClick={togglePlay} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 transition hover:border-cyan-500/40">{isPlaying ? <Pause size={14} /> : <Play size={14} />}{isPlaying ? 'Pause replay' : 'Play replay'}</button>
          <div className="flex rounded-lg border border-slate-800 bg-slate-900 p-1">{([1, 2, 4] as const).map((speed) => <button type="button" key={speed} onClick={() => setPlaybackSpeed(speed)} className={`rounded-md px-2.5 py-1 text-[11px] transition ${playbackSpeed === speed ? 'bg-cyan-400/15 text-cyan-300' : 'text-slate-500 hover:text-slate-200'}`}>{speed}x</button>)}</div>
          <span className="inline-flex items-center gap-1.5 px-1 text-[10px] uppercase tracking-wide text-emerald-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> {isPlaying ? 'Replay running' : 'Replay paused'}</span>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(340px,0.95fr)]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setExploded((value) => !value)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[10px] transition ${exploded ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-200' : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'}`}><Box size={13} />{exploded ? 'Collapse assemblies' : 'Exploded view'}</button>
            <button type="button" onClick={() => setHeatmapMode((value) => !value)} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[10px] transition ${heatmapMode ? 'border-rose-400/40 bg-rose-400/10 text-rose-200' : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'}`}><Flame size={13} />{heatmapMode ? 'Heatmap on' : 'Thermal heatmap'}</button>
            <button type="button" onClick={() => setResetCameraSignal((value) => value + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-[10px] text-slate-400 hover:text-white"><Camera size={13} /> Reset camera</button>
            <button type="button" onClick={() => setShowAssistant(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/25 bg-cyan-500/5 px-3 py-2 text-[10px] text-cyan-200 hover:bg-cyan-500/10"><Bot size={13} /> Ask AI assistant</button>
          </div>
          <div className="relative h-[400px] overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 sm:h-[470px]">
            <MachineTwin3D machine={machine} rpm={override('rpm', telemetry.rpm)} components={scenarioComponents} selectedComponent={activeComponentKey} onSelectComponent={setSelectedComponent} exploded={exploded} heatmapMode={heatmapMode} resetCameraSignal={resetCameraSignal} />
            <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
              {componentOrder.map((key) => (
                <button type="button" key={key} onClick={() => setSelectedComponent(key)} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[10px] backdrop-blur transition ${activeComponentKey === key ? 'border-cyan-400/50 bg-slate-950/90 text-cyan-200' : 'border-slate-700/70 bg-slate-950/65 text-slate-400 hover:text-white'}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusDot[scenarioComponents[key].status]}`} />{componentNames[key]}
                </button>
              ))}
            </div>
            <div className="absolute bottom-4 right-4 rounded-lg border border-slate-700/60 bg-slate-950/75 px-3 py-2 backdrop-blur"><p className="text-[9px] uppercase tracking-wider text-slate-500">Rotor speed</p><p className="mt-0.5 text-sm font-semibold tabular-nums">{Math.round(override('rpm', telemetry.rpm)).toLocaleString()} <span className="text-[10px] font-normal text-slate-500">RPM</span></p></div>
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center">
            <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${scenarioComponents[activeComponentKey].status === 'critical' ? 'bg-rose-500/10 text-rose-300' : scenarioComponents[activeComponentKey].status === 'warning' ? 'bg-amber-500/10 text-amber-300' : 'bg-emerald-500/10 text-emerald-300'}`}><Zap size={18} /></div>
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold">{selectedComponentInfo.label}</h2><span className={`rounded-full border px-2 py-0.5 text-[9px] uppercase ${statusClass[scenarioComponents[activeComponentKey].status]}`}>{scenarioComponents[activeComponentKey].status}</span><span className="text-xs text-slate-500">{scenarioComponents[activeComponentKey].score}% health · {scenarioComponents[activeComponentKey].tempC.toFixed(0)}°C · {selectedComponentInfo.vibrationMmS.toFixed(1)} mm/s</span></div><p className="mt-1 text-xs leading-5 text-slate-400">{selectedComponentInfo.note}</p></div>
            <ChevronDown className="hidden shrink-0 rotate-[-90deg] text-slate-600 sm:block" size={16} />
          </div>
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Live health &amp; RUL</h2><span className="text-[10px] text-slate-500">SIMULATED AI4I TELEMETRY</span></div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div><p className="text-[10px] text-slate-500">Health</p><p className={`mt-1 text-xl font-semibold ${metrics.healthScore < 55 ? 'text-rose-300' : metrics.healthScore < 78 ? 'text-amber-300' : 'text-emerald-300'}`}>{metrics.healthScore}<span className="text-xs text-slate-500">%</span></p></div>
              <div><p className="text-[10px] text-slate-500">Failure risk</p><p className={`mt-1 text-xl font-semibold ${metrics.failureRisk > 60 ? 'text-rose-300' : metrics.failureRisk > 25 ? 'text-amber-300' : 'text-emerald-300'}`}>{metrics.failureRisk}<span className="text-xs text-slate-500">%</span></p></div>
              <div><p className="text-[10px] text-slate-500">RUL cycles</p><p className="mt-1 text-xl font-semibold text-slate-100">{metrics.rulCycles.toLocaleString()}</p></div>
            </div>
            <div className="mt-4 border-t border-slate-800 pt-3"><p className="text-[10px] text-slate-500">Detected failure mode</p><p className="mt-1 text-xs font-medium text-slate-200">{metrics.failureMode}</p></div>
          </section>

          <section className="rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-cyan-300">TwinPulse root-cause assistant</p>
            <p className="mt-3 text-sm leading-6 text-slate-200">{metrics.rootCauseSummary}</p>
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-950/50 p-3"><span className="mt-0.5 shrink-0 text-cyan-300"><Thermometer size={14} /></span><p className="text-[11px] leading-5 text-slate-400">Selected part: <span className="text-slate-200">{selectedComponentInfo.label}</span> — {selectedComponentInfo.note}</p></div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">What-if process simulator</h2><p className="mt-1 text-[10px] leading-4 text-slate-500">Adjust process inputs to preview impact on risk and twin heatmap.</p></div><button type="button" onClick={resetWhatIf} className="inline-flex shrink-0 items-center gap-1 text-[10px] text-slate-400 transition hover:text-cyan-300"><RotateCcw size={12} /> Reset to live</button></div>
            <div className="mt-5 space-y-4">
              <Slider label="Spindle speed (RPM)" value={override('rpm', telemetry.rpm)} min={500} max={10_000} step={50} unit="" onChange={setOverride('rpm')} />
              <Slider label="Torque (Nm)" value={override('torqueNm', telemetry.torqueNm)} min={0} max={100} step={0.5} unit="" onChange={setOverride('torqueNm')} />
              <Slider label="Ambient temp offset" value={override('ambientTempOffset', 0)} min={-10} max={15} step={0.5} unit=" K" onChange={setOverride('ambientTempOffset')} />
              <Slider label="Cooling rate" value={override('coolingRate', 50)} min={0} max={100} step={1} unit="%" onChange={setOverride('coolingRate')} />
            </div>
          </section>
        </aside>
      </section>

      <section>
        <div className="mb-3"><h2 className="text-sm font-semibold">Live telemetry snapshot</h2><p className="mt-1 text-[10px] text-slate-500">Current reading compared with typical operating thresholds.</p></div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Air temp', value: telemetry.airTempK, unit: 'K', threshold: 300, higherIsBad: true },
            { label: 'Process temp', value: telemetry.processTempK, unit: 'K', threshold: 310, higherIsBad: true },
            { label: 'RPM', value: override('rpm', telemetry.rpm), unit: '', threshold: 8_500, higherIsBad: true },
            { label: 'Torque', value: override('torqueNm', telemetry.torqueNm), unit: 'Nm', threshold: 65, higherIsBad: true },
            { label: 'Tool wear', value: telemetry.toolWearMin, unit: 'min', threshold: 120, higherIsBad: true },
          ].map((item) => {
            const outOfBand = item.higherIsBad && item.value > item.threshold
            return <div key={item.label} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3"><p className="text-[10px] text-slate-500">{item.label}</p><p className={`mt-1 text-base font-semibold tabular-nums ${outOfBand ? 'text-amber-300' : 'text-slate-100'}`}>{Number(item.value).toFixed(item.unit === '' ? 0 : 1)} <span className="text-[10px] font-normal text-slate-500">{item.unit}</span></p><p className="mt-1 text-[9px] text-slate-600">Guide ≤ {item.threshold} {item.unit}</p></div>
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <div className="mb-4"><h2 className="text-sm font-semibold">Temperature trend</h2><p className="mt-1 text-[10px] text-slate-500">Air and process temperature · Kelvin</p></div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <defs><linearGradient id="processFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.24} /><stop offset="95%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={30} />
                <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 10, fontSize: 11 }} labelStyle={{ color: '#94a3b8' }} />
                <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                <Area type="monotone" dataKey="processTempK" name="Process temp" stroke="#22d3ee" fill="url(#processFill)" strokeWidth={2} />
                <Line type="monotone" dataKey="airTempK" name="Air temp" stroke="#818cf8" strokeWidth={1.5} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <div className="mb-4"><h2 className="text-sm font-semibold">Load &amp; health trend</h2><p className="mt-1 text-[10px] text-slate-500">Torque (Nm) and predicted health score (%)</p></div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} minTickGap={30} />
                <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 10, fontSize: 11 }} labelStyle={{ color: '#94a3b8' }} />
                <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                <Line yAxisId="left" type="monotone" dataKey="torqueNm" name="Torque" stroke="#fbbf24" strokeWidth={2} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="healthScore" name="Health" stroke="#34d399" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
      {showAssistant && <RootCauseAssistant machine={machine} onClose={() => setShowAssistant(false)} />}
      {showWorkOrder && <WorkOrderModal initialMachineId={machine.id} onClose={() => setShowWorkOrder(false)} />}
    </div>
  )
}
