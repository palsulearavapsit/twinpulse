# TwinPulse XR — WebXR Industrial Digital Twin for Predictive Maintenance

> **Realms 2.0 — National XR Hackathon (`IND-02`)**  
> A zero-install, browser-based **WebXR Industrial Digital Twin** that brings enterprise-grade predictive maintenance, interactive 3D spatial diagnostics, and live "what-if" process optimization to small and medium-sized factories (SMEs)—without dedicated VR headsets, GPU clusters, or complex IT/OT lock-in.

---

## 1. Project Identity

* **Project Name:** **TwinPulse XR**
* **Tagline:** *See failures before they happen—right in your browser.*
* **Track:** `IND-02` — XR-Based Industrial Digital Twin for Predictive Maintenance and Process Optimization
* **Deployment Model:** 100% Software-Only, Hardware-Agnostic (React + Vercel + Supabase)

---

## 2. Feature Breakdown: Default Features vs. USPs

To build a credible prototype, **TwinPulse XR** implements the industry-standard baseline features found in enterprise suites (**Default Features**) and differentiates through accessibility, UX, and explainability (**USPs**).

### A. Default Features (Industry Baseline — Prototype v1)
These are the expected core capabilities present in major industrial digital twin platforms:

1. **Role-Based Authentication & Plant Floor Overview (`/login` → `/overview`)**
   * Email/password authentication via **Supabase Auth** with role tags (*Operator*, *Maintenance Engineer*, *Plant Manager*).
   * Multi-asset KPI dashboard displaying **Active Machines**, **Predicted Alerts**, **Avg. Health Score**, and **Estimated Downtime Saved**.
   * Color-coded machine status cards (`Healthy` / `Warning` / `Critical`) linking directly to each machine's 3D view.
2. **Interactive 3D Machine Digital Twin (`/twin/:machineId`)**
   * Real-time 3D industrial asset viewer powered by **React Three Fiber (`Three.js`)** with `OrbitControls` (zoom, pan, rotate).
   * Clickable individual sub-components (spindle, motor, bearing, cooling unit) with dynamic status color-coding.
3. **Real-Time Telemetry Streaming & Live Charts**
   * Time-series monitoring of operational metrics (`air_temp`, `process_temp`, `rotational_speed`, `torque`, `tool_wear`) synced from **Supabase** using **AI4I 2020** (and optionally **NASA C-MAPSS**).
   * Interactive live charts built with `recharts` alongside **Play / Pause / Speed** replay controls for live demo walkthroughs.
4. **Predictive Maintenance & Anomaly Alert Engine**
   * Real-time **Health Score (0–100%)**, **Failure Probability**, and **Estimated Remaining Useful Life (RUL)** indicators.
   * Automated detection of specific failure modes (*Tool Wear Failure*, *Heat Dissipation Failure*, *Power/Overstrain Failure*).
5. **Maintenance Work-Order & Alert Queue (`/alerts`)**
   * Prioritized list of predicted failures showing severity, affected 3D component, and timestamp.
   * One-click **Acknowledge / Assign / Resolve** actions synced live to Supabase PostgreSQL.

### B. Unique Selling Propositions (USPs — What Sets TwinPulse XR Apart)
These address the exact market gaps left by heavy enterprise platforms (Siemens, PTC, AWS, Azure) and analytics-only open-source repos:

1. **Zero-Install WebXR for SMEs (Accessibility USP)**
   * Runs entirely in a standard web browser on any laptop or tablet—no VR headset, CAD workstation, or months of IT/OT deployment required.
   * Optional **WebXR toggle** (`@react-three/xr`) lets users step into VR/AR mode seamlessly from the exact same React codebase.
2. **Unified Analytics-to-3D Spatial Mapping (Visual UX USP)**
   * Bridges the gap between raw Python/CSV anomaly scripts and flat 2D dashboards by mapping sensor spikes directly onto glowing, clickable 3D machine parts.
3. **Live Operator "What-If" Optimization Sliders (Interactive Simulation USP)**
   * Unlike offline engineering simulation suites, non-specialist operators can drag live sliders (**RPM**, **Torque/Load**, **Ambient Temp**, **Cooling Rate**) right beside the 3D twin and instantly watch the component heatmap, health score, and failure risk respond in real time.
4. **Plain-English Root-Cause & Action Drawer (Decision-Support USP)**
   * Translates raw telemetry alerts into a concise, actionable recommendation (e.g., *"Spindle torque has exceeded safe threshold with 89% tool wear—reduce RPM by 15% or schedule bearing inspection"*).
5. **Hardware-Agnostic Plug-and-Play Ingestion**
   * Built to accept live SCADA/MQTT/REST streams, CSV uploads, or simulated dataset playback through Supabase with zero new hardware required.
6. **One-Click Demo Guest Mode**
   * Lets judges and stakeholders bypass registration to jump straight into a live simulated factory floor.

---

## 3. Recommended Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 18/19 + TypeScript + Vite** | Fast dev server, type safety, and seamless Vercel deployment |
| **Styling & UI** | **Tailwind CSS + `lucide-react`** | Clean dark industrial dashboard UI with responsive layouts |
| **3D Engine** | **`three` + `@types/three`** | Core WebGL 3D rendering engine |
| **React 3D Renderer** | **`@react-three/fiber` + `@react-three/drei`** | Declarative 3D components, `OrbitControls`, lighting, `Html` tooltips, and `.glb` loading |
| **WebXR (Optional)** | **`@react-three/xr`** | One-click VR/AR session support + built-in headset emulator |
| **State Management** | **`zustand`** | Smooth 60 FPS high-frequency telemetry updates without full React re-renders |
| **Data Visualization** | **`recharts`** | Synchronized real-time temperature, torque, RPM, and wear curves |
| **Routing** | **`react-router-dom`** | Protected routes (`/login`, `/overview`, `/twin/:machineId`, `/alerts`) |
| **Database & Backend** | **Supabase (PostgreSQL + Auth + Realtime)** | User auth, machine state, telemetry logs, alert queue, and live updates |
| **Hosting & CI/CD** | **Vercel** | Zero-config frontend hosting directly from GitHub |

---

## 4. Application Routes & MVP Flow

```text
/login              → Supabase Auth + Role selector + 1-Click Demo Guest Mode
/overview           → Plant Floor KPIs + Color-coded Machine Health Cards
/twin/:machineId    → 3D/WebXR Machine Twin + Live Charts + "What-If" Sliders + AI Drawer
/alerts             → Prioritized Predictive Maintenance Log & Work-Order Queue
```

---

## 5. Planned Supabase Database Schema

* **`machines`** — `id`, `name`, `type`, `location`, `health_score`, `status` (`healthy` | `warning` | `critical`), `updated_at`
* **`telemetry_logs`** — `id`, `machine_id`, `air_temp`, `process_temp`, `rotational_speed`, `torque`, `tool_wear`, `failure_label`, `recorded_at`
* **`alerts`** — `id`, `machine_id`, `component`, `severity`, `message`, `recommendation`, `status` (`open` | `acknowledged` | `resolved`), `created_at`

---

## 6. Quick Start (Local Setup)

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/twinpulse-xr.git
cd twinpulse-xr

# 2. Install core dependencies
npm install

# 3. Install 3D / XR, charts, routing, and Supabase packages
npm install three @types/three @react-three/fiber @react-three/drei zustand recharts react-router-dom lucide-react @supabase/supabase-js

# 4. Configure environment variables (.env)
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# 5. Start the development server
npm run dev
```

---

## 7. Team Split (1-Week Sprint)

* **Dev 1 — 3D / XR Scene:** React Three Fiber machine model, clickable hotspots, color-coded health heatmap, optional `@react-three/xr` toggle.
* **Dev 2 — Supabase & Data Pipeline:** Database schema, Auth + Demo mode, AI4I 2020 dataset seeding, Realtime subscriptions, and alert rules.
* **Dev 3 — Dashboard UI & Simulation:** `/login`, `/overview`, `/alerts`, `recharts` telemetry panels, and live "What-If" slider math.