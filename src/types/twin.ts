export type MachineStatus = 'healthy' | 'warning' | 'critical'

export type ComponentKey = 'spindle' | 'motor' | 'bearing' | 'cooling'

export interface ComponentHealth {
  key: ComponentKey
  label: string
  score: number
  status: MachineStatus
  tempC: number
  vibrationMmS: number
  note: string
}

export interface TelemetryPoint {
  timestamp: string
  airTempK: number
  processTempK: number
  rpm: number
  torqueNm: number
  toolWearMin: number
  healthScore: number
  failureRisk: number
}

export interface Machine {
  id: string
  name: string
  type: string
  location: string
  status: MachineStatus
  healthScore: number
  rulCycles: number
  failureMode: string
  activeAlertsCount: number
  components: Record<ComponentKey, ComponentHealth>
  currentTelemetry: TelemetryPoint
  history: TelemetryPoint[]
}

export type AlertSeverity = Exclude<MachineStatus, 'healthy'>
export type AlertStatus = 'open' | 'acknowledged' | 'resolved'
export type UserRole = 'Operator' | 'Maintenance Engineer' | 'Plant Manager'
export type FailureMode =
  | 'Normal Operation'
  | 'Tool Wear Failure (TWF)'
  | 'Heat Dissipation Failure (HDF)'
  | 'Power / Overstrain Failure (OSF)'

export interface MaintenanceAlert {
  id: string
  machineId: string
  machineName: string
  componentKey: ComponentKey
  severity: AlertSeverity
  title: string
  rootCause: string
  recommendedAction: string
  status: AlertStatus
  createdAt: string
}

export interface WhatIfState {
  rpm?: number
  torqueNm?: number
  ambientTempOffset?: number
  coolingRate?: number
}

export type WhatIfOverrides = WhatIfState

export interface RiskMetrics {
  healthScore: number
  failureRisk: number
  rulCycles: number
  failureMode: FailureMode
  rootCauseSummary: string
  componentHealth: Record<ComponentKey, number>
  recommendedWhatIf: Required<WhatIfState>
}
