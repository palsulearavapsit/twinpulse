import { create } from 'zustand'
import { mockAlerts, mockMachines } from '../data/mockMachines'
import type {
  AlertStatus,
  ComponentKey,
  Machine,
  MachineStatus,
  MaintenanceAlert,
  RiskMetrics,
  TelemetryPoint,
  WhatIfOverrides,
} from '../types/twin'

interface TwinState {
  machines: Machine[]
  alerts: MaintenanceAlert[]
  isPlaying: boolean
  playbackSpeed: 1 | 2 | 4
  selectedMachineId: string | null
  whatIf: WhatIfOverrides
  setSelectedMachineId: (machineId: string) => void
  tickTelemetry: () => void
  togglePlay: () => void
  setPlaybackSpeed: (speed: 1 | 2 | 4) => void
  updateWhatIf: (updates: WhatIfOverrides) => void
  resetWhatIf: () => void
  applyRecommendedFix: (machineId: string) => void
  addAlert: (alert: MaintenanceAlert) => void
  updateAlertStatus: (id: string, status: AlertStatus) => void
  resetDemoData: () => void
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const statusFor = (score: number): MachineStatus => score < 55 ? 'critical' : score < 78 ? 'warning' : 'healthy'

export function computeRiskMetrics(telemetry: TelemetryPoint, whatIf: WhatIfOverrides = {}): RiskMetrics {
  const rpm = whatIf.rpm ?? telemetry.rpm
  const torqueNm = whatIf.torqueNm ?? telemetry.torqueNm
  const ambientTempOffset = whatIf.ambientTempOffset ?? 0
  const coolingRate = whatIf.coolingRate ?? 50
  const effectiveProcessTemp = telemetry.processTempK + ambientTempOffset - (coolingRate - 50) * 0.055
  const torquePenalty = Math.max(0, torqueNm - 34) * 0.72
  const speedPenalty = Math.max(0, rpm - 5_500) * 0.0021 + Math.max(0, 1_700 - rpm) * 0.006
  const heatPenalty = Math.max(0, effectiveProcessTemp - 306) * 1.55
  const wearPenalty = telemetry.toolWearMin * 0.13
  const failureRisk = clamp(Math.round(telemetry.failureRisk * 0.1 + torquePenalty + speedPenalty + heatPenalty + wearPenalty * 0.6), 1, 99)
  const healthScore = clamp(Math.round(100 - failureRisk * 0.64 - Math.max(0, effectiveProcessTemp - 310) * 0.7), 1, 100)
  const rulCycles = Math.max(24, Math.round((100 - failureRisk) * 72 + healthScore * 14))

  let failureMode: RiskMetrics['failureMode'] = 'Normal Operation'
  let rootCauseSummary = 'Operating conditions are stable. Keep the current process settings and continue routine condition monitoring.'
  let recommendedWhatIf = {
    rpm: Math.round(telemetry.rpm * 0.95),
    torqueNm: Math.min(telemetry.torqueNm, 40),
    ambientTempOffset: -10,
    coolingRate: 100,
  }
  if (torqueNm > 68 || (torqueNm > 52 && rpm < 2_000)) {
    failureMode = 'Power / Overstrain Failure (OSF)'
    rootCauseSummary = `Torque is loading the drive beyond its comfortable range (${torqueNm.toFixed(1)} Nm). Reduce the torque target toward 40 Nm and verify the load or relief-valve setting to ease bearing stress.`
    recommendedWhatIf = { rpm: Math.max(1_500, rpm), torqueNm: 40, ambientTempOffset: -10, coolingRate: 100 }
  } else if (telemetry.toolWearMin > 120) {
    failureMode = 'Tool Wear Failure (TWF)'
    rootCauseSummary = `Tool wear has accumulated to ${Math.round(telemetry.toolWearMin)} minutes, increasing friction and spindle heat. Replace or inspect the cutting tool and reduce RPM by about 5% until temperatures settle.`
    recommendedWhatIf = { rpm: Math.round(rpm * 0.95), torqueNm: Math.min(torqueNm, 40), ambientTempOffset: -5, coolingRate: 90 }
  } else if (effectiveProcessTemp > 311 || ambientTempOffset > 5) {
    failureMode = 'Heat Dissipation Failure (HDF)'
    rootCauseSummary = `Process temperature is elevated at ${effectiveProcessTemp.toFixed(1)} K, so heat is not leaving the system quickly enough. Increase cooling rate and lower the ambient temperature offset to recover thermal headroom.`
    recommendedWhatIf = { rpm: Math.round(rpm * 0.95), torqueNm: Math.min(torqueNm, 40), ambientTempOffset: -10, coolingRate: 100 }
  }
  const componentHealth = {
    spindle: clamp(Math.round(healthScore - Math.max(0, effectiveProcessTemp - 305) * 0.6), 1, 100),
    motor: clamp(Math.round(healthScore - Math.max(0, torqueNm - 35) * 0.4), 1, 100),
    bearing: clamp(Math.round(healthScore - Math.max(0, torqueNm - 30) * 0.55), 1, 100),
    cooling: clamp(Math.round(healthScore - Math.max(0, effectiveProcessTemp - 300) * 0.5 + (coolingRate - 50) * 0.1), 1, 100),
  }
  return { healthScore, failureRisk, rulCycles, failureMode, rootCauseSummary, componentHealth, recommendedWhatIf }
}

function componentStatus(score: number): MachineStatus {
  return statusFor(score)
}

function nextTelemetry(machine: Machine, now: number): TelemetryPoint {
  const phase = now / 18_000 + machine.id.length
  const current = machine.currentTelemetry
  const severityDrift = machine.status === 'critical' ? 1 : machine.status === 'warning' ? 0.35 : 0
  return {
    timestamp: new Date(now).toISOString(),
    airTempK: Number((current.airTempK + Math.sin(phase) * 0.4).toFixed(1)),
    processTempK: Number((current.processTempK + Math.cos(phase * 0.8) * (0.55 + severityDrift * 0.2)).toFixed(1)),
    rpm: Math.max(0, Math.round(current.rpm + Math.sin(phase * 0.65) * 28)),
    torqueNm: Number(Math.max(0, current.torqueNm + Math.cos(phase) * (1.1 + severityDrift * 0.4)).toFixed(1)),
    toolWearMin: Math.min(250, current.toolWearMin + (machine.status === 'healthy' ? 0.05 : 0.16)),
    healthScore: current.healthScore,
    failureRisk: current.failureRisk,
  }
}

export const useTwinStore = create<TwinState>((set) => ({
  machines: mockMachines,
  alerts: mockAlerts,
  isPlaying: false,
  playbackSpeed: 1,
  selectedMachineId: null,
  whatIf: {},
  setSelectedMachineId: (machineId) => set((state) => ({
    selectedMachineId: machineId,
    whatIf: state.selectedMachineId === machineId ? state.whatIf : {},
  })),
  tickTelemetry: () => set((state) => {
    const now = Date.now()
    const machines = state.machines.map((machine) => {
      const telemetry = nextTelemetry(machine, now)
      const metrics = computeRiskMetrics(telemetry)
      const status = statusFor(metrics.healthScore)
      const history = [...machine.history, { ...telemetry, healthScore: metrics.healthScore, failureRisk: metrics.failureRisk }].slice(-40)
      return {
        ...machine,
        status,
        healthScore: metrics.healthScore,
        rulCycles: metrics.rulCycles,
        failureMode: metrics.failureMode,
        currentTelemetry: history[history.length - 1],
        history,
        components: Object.fromEntries(
          (Object.entries(machine.components) as [ComponentKey, Machine['components'][ComponentKey]][]).map(([key, value]) => {
            const score = clamp(Math.round(value.score + (metrics.healthScore - machine.healthScore) * 0.12), 1, 100)
            return [key, { ...value, score, status: componentStatus(score) }]
          }),
        ) as Machine['components'],
      }
    })
    const alerts = state.alerts.map((alert) => {
      if (alert.status === 'resolved') return alert
      const machine = machines.find((item) => item.id === alert.machineId)
      return machine ? { ...alert, severity: machine.status === 'critical' ? 'critical' as const : 'warning' as const } : alert
    })
    return {
      machines,
      alerts,
      whatIf: state.whatIf,
    }
  }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  updateWhatIf: (updates) => set((state) => ({ whatIf: { ...state.whatIf, ...updates } })),
  resetWhatIf: () => set({ whatIf: {} }),
  applyRecommendedFix: (machineId) => set((state) => {
    const machine = state.machines.find((item) => item.id === machineId)
    if (!machine) return state
    const metrics = computeRiskMetrics(machine.currentTelemetry, state.whatIf)
    return {
      selectedMachineId: machineId,
      whatIf: { ...state.whatIf, ...metrics.recommendedWhatIf },
    }
  }),
  addAlert: (alert) => set((state) => {
    const alerts = [alert, ...state.alerts]
    return {
      alerts,
      machines: state.machines.map((machine) => machine.id === alert.machineId
        ? { ...machine, activeAlertsCount: machine.activeAlertsCount + 1 }
        : machine),
    }
  }),
  updateAlertStatus: (id, status) => set((state) => {
    const alerts = state.alerts.map((alert) => alert.id === id ? { ...alert, status } : alert)
    const machines = state.machines.map((machine) => ({
      ...machine,
      activeAlertsCount: alerts.filter((alert) => alert.machineId === machine.id && alert.status !== 'resolved').length,
    }))
    return { alerts, machines }
  }),
  resetDemoData: () => set({
    machines: mockMachines,
    alerts: mockAlerts,
    isPlaying: false,
    playbackSpeed: 1,
    selectedMachineId: null,
    whatIf: {},
  }),
}))

