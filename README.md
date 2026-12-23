# TwinPulse XR

> **Zero-install, browser-based Industrial Digital Twin & Predictive Maintenance Platform**  
> Built for **Realms 2.0 – National XR Hackathon** | Track: `IND-02` *(XR-Based Industrial Digital Twin for Predictive Maintenance and Process Optimization)*

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Three.js](https://img.shields.io/badge/Three.js-React_Three_Fiber-000000?logo=three.js&logoColor=white)](https://r3f.docs.pmnd.rs)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Ready-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)

---

## Overview

Industrial downtime costs manufacturers heavily because monitoring relies on fragmented 2D dashboards and reactive maintenance. While enterprise suites (Siemens Xcelerator, NVIDIA Omniverse, PTC ThingWorx, AWS IoT TwinMaker) require heavy IT/OT integration, high annual licensing, and dedicated GPU workstations, open-source predictive maintenance repos stop at backend Python scripts with no 3D/XR interface.

**TwinPulse XR** bridges that gap for small and mid-sized factories: a lightweight, browser-based 3D Digital Twin combining **spatial diagnostics**, **AI-driven predictive maintenance**, **interactive "what-if" parameter simulation**, and **plain-English root-cause guidance**—with zero headsets, zero extra hardware, and zero local installation required.

---

## Key Features

### Standard Baseline Features (Industry Parity)
- **Interactive 3D Digital Twin:** Real-time procedural 3D industrial machine (`spindle`, `motor`, `bearing`, `cooling`) built with **React Three Fiber** and **Three.js**, featuring smooth `OrbitControls`, RPM-driven rotor animation, and clickable health-coded components (`Healthy` / `Warning` / `Critical`).
- **Live Telemetry & Time-Series Charts:** Simulated **AI4I 2020**–style industrial telemetry (`airTempK`, `processTempK`, `rpm`, `torqueNm`, `toolWearMin`) with **Play / Pause** and **1x / 2x / 4x** replay controls plus responsive **Recharts** trend visualizations.
- **Predictive Health & Anomaly Scoring:** Live **Health Score (0–100%)**, **Failure Risk (%)**, **Estimated Remaining Useful Life (RUL)**, and failure-mode classification (`Tool Wear Failure`, `Heat Dissipation Failure`, `Power / Overstrain Failure`).
- **Role-Based Dashboard & Auth:** Protected routing with **Supabase Auth** integration and a 1-click **Demo Guest Mode** supporting `Operator`, `Maintenance Engineer`, and `Plant Manager` views.
- **Alerts & Work-Order Management:** Filterable alert center (`All`, `Open`, `Acknowledged`, `Resolved`), manual work-order creation modal, status updates, and direct jump links to inspect any asset in 3D.
- **CSV Reporting:** One-click client-side export for **Plant Health Reports** and **Maintenance Alert Logs**.

### Hackathon USPs (What Sets TwinPulse XR Apart)
- **Zero-Install WebXR Accessibility:** Launches directly in any modern browser on a laptop or tablet—no VR headset, GPU workstation, or CAD/PLM lock-in required.
- **Live "What-If" Process Optimization Simulator:** Interactive operator sliders (`RPM`, `Torque`, `Ambient Temp Offset`, `Cooling Rate`) immediately update the 3D machine's rotation speed, component color heatmap, health score, failure risk, and RUL in real time.
- **Plain-English AI Root-Cause Assistant:** Built-in slide-over diagnostic drawer that explains *why* a component is degrading in plain language, answers grounded telemetry questions, and includes a **1-click "Apply Recommended Fix"** button to restore safe operating parameters live.
- **3D Inspection Modes:** Toggle **Exploded View** (smoothly separates internal assemblies), **Thermal / Risk Heatmap Mode** (emphasizes failing parts with glowing warning rings), and **Reset Camera**.
- **Hardware-Agnostic Data Layer:** Works out of the box with simulated AI4I 2020 sensor streams inside Zustand and transitions cleanly to **Supabase** (PostgreSQL + Realtime + Auth) via environment variables.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React + TypeScript + Vite |
| **Styling & UI** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| **3D / XR Engine** | Three.js, `@react-three/fiber`, `@react-three/drei` |
| **State Management** | Zustand (`useAuthStore`, `useTwinStore`) |
| **Data Visualization** | Recharts |
| **Routing** | React Router (`react-router-dom`) |
| **Backend & Database** | Supabase (`@supabase/supabase-js`) — Auth, PostgreSQL, Realtime *(safe local fallback enabled)* |
| **Deployment** | Vercel |

---

## Application Routes

| Route | Purpose |
| :--- | :--- |
| `/login` | Role-aware authentication screen with Supabase login + 1-click **Demo Mode** |
| `/overview` | Plant floor KPI strip, role-based insight banner, search/filter/sort, CSV export, and asset grid |
| `/twin/:machineId` | Interactive 3D digital twin, Exploded/Heatmap modes, What-If Simulator, AI Assistant Drawer, and Recharts trends |
| `/alerts` | Maintenance alert queue, filter tabs with counts, manual Work-Order modal, and CSV export |
| `/settings` | Data-source status (`Simulated` vs `Supabase`), replay controls, and **Reset Demo Data** |

### Seeded Industrial Assets
- **`CNC-01`** — Haas VF-2SS CNC Mill *(Bay A — Warning: elevated tool wear & spindle heat)*
- **`TRB-02`** — Industrial Steam Turbine Unit *(Bay B — Healthy)*
- **`HYD-03`** — High-Pressure Hydraulic Press *(Bay C — Critical: torque overstrain & bearing vibration)*
- **`CMP-04`** — Rotary Screw Air Compressor *(Bay D — Healthy)*

---

## Project Structure

```text
src/
├── components/
│   ├── AppShell.tsx            # Top navigation, live status pill, global replay timer
│   ├── MachineTwin3D.tsx       # Procedural 3D twin (Exploded, Heatmap, Camera Reset)
│   ├── RootCauseAssistant.tsx  # Slide-over diagnostic assistant + Apply Fix action
│   └── WorkOrderModal.tsx      # Manual maintenance ticket creation modal
├── data/
│   └── mockMachines.ts         # AI4I 2020-style seeded machines & 24-point histories
├── lib/
│   └── supabase.ts             # Safe-null Supabase client initialization
├── pages/
│   ├── LoginPage.tsx           # Auth & 1-click Demo Mode
│   ├── OverviewPage.tsx        # Role-aware plant floor dashboard
│   ├── TwinDetailPage.tsx      # 3D Twin + What-If Simulator + Telemetry Charts
│   ├── AlertsPage.tsx          # Alert center & work-order workflow
│   └── SettingsPage.tsx        # Data source indicator & demo reset
├── store/
│   ├── useAuthStore.ts         # Auth & role state
│   └── useTwinStore.ts         # Machines, telemetry replay, risk engine, alerts
├── types/
│   └── twin.ts                 # Strict TypeScript interfaces
├── utils/
│   └── exportCsv.ts            # Browser-side CSV download helper
├── App.tsx                     # Protected route definitions
└── index.css                   # Tailwind v4 dark control-room theme
```

---

## Local Setup

```bash
# 1. Clone the repository
git clone [https://github.com/palsulearavapsit/twinpulse.git](https://github.com/palsulearavapsit/twinpulse.git)
cd twinpulse

# 2. Install dependencies
npm install

# 3. (Optional) Configure Supabase keys in .env
#    Leave blank to run directly in Demo Mode with simulated telemetry
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

# 4. Start development server
npm run dev
```

Build and lint:
```bash
npm run build
npm run lint
```

---

## Roadmap

- [x] **Phase 1:** Core frontend, auth shell, seeded telemetry, procedural 3D twin, what-if simulator, Recharts trends
- [x] **Phase 2:** Exploded & thermal heatmap 3D modes, AI Root-Cause Assistant drawer, role-aware overview, work orders, CSV export, Settings
- [ ] **Phase 3:** Live Supabase PostgreSQL persistence (`machines`, `telemetry_logs`, `alerts`), Realtime subscriptions, and full AI4I 2020 CSV ingestion
- [ ] **Phase 4:** Optional WebXR headset toggle (`@react-three/xr`) and custom `.glb` machine asset support

---

## License

Built as an open hackathon prototype for **Realms 2.0 (`IND-02`)**.