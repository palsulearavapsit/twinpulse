import type {
  ComponentHealth,
  ComponentKey,
  Machine,
  MaintenanceAlert,
  MachineStatus,
  TelemetryPoint,
} from '../types/twin'

const component = (
  key: ComponentKey,
  label: string,
  score: number,
  tempC: number,
  vibrationMmS: number,
  note: string,
): ComponentHealth => ({
  key,
  label,
  score,
  status: score < 55 ? 'critical' : score < 78 ? 'warning' : 'healthy',
  tempC,
  vibrationMmS,
  note,
})

function createHistory(
  profile: {
    airTempK: number
    processTempK: number
    rpm: number
    torqueNm: number
    toolWearMin: number
    healthScore: number
    failureRisk: number
  },
  seed: number,
): TelemetryPoint[] {
  return Array.from({ length: 24 }, (_, index) => {
    const phase = index / 3 + seed
    const progress = (index + 1) / 24
    return {
      timestamp: new Date(Date.now() - (23 - index) * 60_000).toISOString(),
      airTempK: Number((profile.airTempK + Math.sin(phase) * 1.15).toFixed(1)),
      processTempK: Number((profile.processTempK + Math.cos(phase * 0.75) * 1.7).toFixed(1)),
      rpm: Math.round(profile.rpm + Math.sin(phase * 0.6) * 34),
      torqueNm: Number((profile.torqueNm + Math.cos(phase) * 2.8).toFixed(1)),
      toolWearMin: Math.round(Math.max(0, profile.toolWearMin * progress + Math.sin(phase) * 1.5)),
      healthScore: Number(Math.min(100, profile.healthScore + (1 - progress) * 2.2).toFixed(1)),
      failureRisk: Number(Math.max(0, profile.failureRisk - (1 - progress) * 2).toFixed(1)),
    }
  })
}

function machine(
  id: string,
  name: string,
  type: string,
  location: string,
  status: MachineStatus,
  profile: {
    airTempK: number
    processTempK: number
    rpm: number
    torqueNm: number
    toolWearMin: number
    healthScore: number
    failureRisk: number
  },
  rulCycles: number,
  failureMode: string,
  componentValues: Record<ComponentKey, ComponentHealth>,
  seed: number,
): Machine {
  const history = createHistory(profile, seed)
  return {
    id,
    name,
    type,
    location,
    status,
    healthScore: profile.healthScore,
    rulCycles,
    failureMode,
    activeAlertsCount: status === 'healthy' ? 0 : 2,
    components: componentValues,
    currentTelemetry: history[history.length - 1],
    history,
  }
}

export const mockMachines: Machine[] = [
  machine(
    'CNC-01',
    'Haas VF-2SS CNC Mill',
    'Vertical CNC machining center',
    'Bay A',
    'warning',
    { airTempK: 298.6, processTempK: 310.8, rpm: 8_420, torqueNm: 42.6, toolWearMin: 176, healthScore: 72, failureRisk: 28 },
    1_240,
    'Tool Wear Failure (TWF)',
    {
      spindle: component('spindle', 'Spindle', 66, 78, 4.1, 'Spindle temperature is trending above its normal operating band.'),
      motor: component('motor', 'Drive motor', 81, 61, 2.2, 'Motor load is stable with a small increase during peak cuts.'),
      bearing: component('bearing', 'Bearing', 77, 67, 3.2, 'Bearing vibration is elevated but not yet critical.'),
      cooling: component('cooling', 'Cooling unit', 85, 43, 1.4, 'Coolant flow is nominal; inspect filters at the next service.'),
    },
    1,
  ),
  machine(
    'TRB-02',
    'Industrial Steam Turbine Unit',
    'Condensing steam turbine',
    'Bay B',
    'healthy',
    { airTempK: 297.4, processTempK: 306.2, rpm: 3_600, torqueNm: 27.8, toolWearMin: 24, healthScore: 94, failureRisk: 4 },
    8_420,
    'Normal Operation',
    {
      spindle: component('spindle', 'Rotor', 95, 54, 1.1, 'Rotor speed and temperature are stable.'),
      motor: component('motor', 'Generator', 93, 52, 1.3, 'Generator output is operating within its expected envelope.'),
      bearing: component('bearing', 'Bearing', 91, 48, 1.5, 'Bearing vibration is low and consistent.'),
      cooling: component('cooling', 'Cooling loop', 94, 39, 0.9, 'Heat exchanger performance is nominal.'),
    },
    2,
  ),
  machine(
    'HYD-03',
    'High-Pressure Hydraulic Press',
    'Hydraulic forming press',
    'Bay C',
    'critical',
    { airTempK: 300.1, processTempK: 318.4, rpm: 1_480, torqueNm: 82.4, toolWearMin: 72, healthScore: 43, failureRisk: 78 },
    180,
    'Power / Overstrain Failure (OSF)',
    {
      spindle: component('spindle', 'Pump drive', 62, 83, 4.8, 'Drive heat is rising as the press works against excess load.'),
      motor: component('motor', 'Hydraulic motor', 48, 91, 7.2, 'Sustained torque is above the recommended operating range.'),
      bearing: component('bearing', 'Bearing', 34, 88, 10.4, 'Severe vibration indicates bearing stress under high press load.'),
      cooling: component('cooling', 'Oil cooler', 57, 69, 3.8, 'Oil temperature is elevated; cooling capacity is close to its limit.'),
    },
    3,
  ),
  machine(
    'CMP-04',
    'Rotary Screw Air Compressor',
    'Oil-injected rotary screw compressor',
    'Bay D',
    'healthy',
    { airTempK: 296.8, processTempK: 303.7, rpm: 2_960, torqueNm: 31.2, toolWearMin: 58, healthScore: 89, failureRisk: 8 },
    5_760,
    'Normal Operation',
    {
      spindle: component('spindle', 'Screw element', 90, 51, 1.7, 'Rotor profile is performing consistently.'),
      motor: component('motor', 'Drive motor', 88, 56, 1.9, 'Motor current is balanced under the current duty cycle.'),
      bearing: component('bearing', 'Bearing', 87, 49, 2.1, 'Bearing signature remains within normal limits.'),
      cooling: component('cooling', 'Oil cooler', 91, 41, 1.1, 'Oil cooler is maintaining a stable discharge temperature.'),
    },
    4,
  ),
]

export const mockAlerts: MaintenanceAlert[] = [
  {
    id: 'ALT-CNC-001',
    machineId: 'CNC-01',
    machineName: 'Haas VF-2SS CNC Mill',
    componentKey: 'spindle',
    severity: 'warning',
    title: 'Spindle heat and tool wear trending high',
    rootCause: 'Extended cutting time has increased tool wear and spindle friction, pushing process temperature above its recent baseline.',
    recommendedAction: 'Inspect the tool insert and spindle lubrication; reduce spindle speed by 5% until temperatures stabilize.',
    status: 'open',
    createdAt: new Date(Date.now() - 18 * 60_000).toISOString(),
  },
  {
    id: 'ALT-CNC-002',
    machineId: 'CNC-01',
    machineName: 'Haas VF-2SS CNC Mill',
    componentKey: 'cooling',
    severity: 'warning',
    title: 'Coolant filter approaching service threshold',
    rootCause: 'A gradual rise in spindle temperature suggests reduced coolant flow through the machine loop.',
    recommendedAction: 'Check coolant concentration and clean the return filter during the next planned stop.',
    status: 'acknowledged',
    createdAt: new Date(Date.now() - 42 * 60_000).toISOString(),
  },
  {
    id: 'ALT-HYD-001',
    machineId: 'HYD-03',
    machineName: 'High-Pressure Hydraulic Press',
    componentKey: 'bearing',
    severity: 'critical',
    title: 'Bearing vibration exceeds safe operating band',
    rootCause: 'High press torque is transferring excessive load into the drive bearing, with vibration reaching 10.4 mm/s.',
    recommendedAction: 'Pause the press, inspect bearing alignment and lubrication, then reduce peak torque before restart.',
    status: 'open',
    createdAt: new Date(Date.now() - 6 * 60_000).toISOString(),
  },
  {
    id: 'ALT-HYD-002',
    machineId: 'HYD-03',
    machineName: 'High-Pressure Hydraulic Press',
    componentKey: 'motor',
    severity: 'critical',
    title: 'Hydraulic motor overstrain detected',
    rootCause: 'Measured torque is sustained above the motor’s rated load, increasing heat and the likelihood of an overstrain failure.',
    recommendedAction: 'Reduce the press load and check relief-valve calibration and hydraulic pressure before resuming production.',
    status: 'open',
    createdAt: new Date(Date.now() - 3 * 60_000).toISOString(),
  },
]

