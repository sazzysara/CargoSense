# CargoSense — Smart Commercial Lorry Safety & 3D Digital Twin Platform

Cleanly organized full-stack **JavaScript** monorepo with a **React + Vite** frontend and an **Express + Node.js** backend (including the integrated 3D Holographic Digital Twin & WebSocket telemetry gateway).

## Project Structure

```
├── frontend/                  # React 19 + Vite + Tailwind CSS v4 (Pure JavaScript)
│   ├── public/images/         # Fleet & scene media assets
│   ├── src/
│   │   ├── components/        # Layout, telemetry overlays & modular Truck3D Digital Twin
│   │   │   ├── layout/
│   │   │   └── Truck3D/       # 3D TruckChassis, Cabin, CargoBody, Wheels, Hardware, HUD & materials
│   │   ├── config/            # Digital Twin vehicle profile & hardware component specs
│   │   ├── data/              # Fleet media metadata
│   │   ├── pages/             # All 16 application pages (.jsx)
│   │   ├── services/          # REST, SSE & WebSocket telemetry clients
│   │   ├── store/             # Zustand Digital Twin state store
│   │   ├── stores/            # Zustand CargoSense app stores (Auth, Theme, Fleet, UI)
│   │   ├── styles/            # Scoped Digital Twin HUD styles
│   │   ├── utils/             # Weight analytics & formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── jsconfig.json
│   ├── vite.config.js         # Proxies /api & /ws -> http://localhost:5000
│   └── package.json
├── backend/                   # Node.js + Express + ws (ESM JavaScript)
│   ├── src/
│   │   ├── config/            # Server & runtime device configuration
│   │   ├── controllers/       # Route handlers (Fleet, Auth, AI, Warehouse, Analytics, Digital Twin Sensors)
│   │   ├── data/              # Seed fleet, routes, pallets & maintenance data
│   │   ├── middleware/        # Not-found & error handlers
│   │   ├── models/            # Historical sensor store (in-memory + optional MongoDB)
│   │   ├── routes/            # Express API routers
│   │   ├── services/          # Fleet sim, AI reasoning, device poller & sensor validator
│   │   ├── simulation/        # Live 1s commercial lorry simulation engine
│   │   ├── websocket/         # WebSocket telemetry broadcaster (/ws)
│   │   ├── app.js             # Express app setup
│   │   └── server.js          # HTTP + WebSocket server entry point
│   ├── .env.example
│   └── package.json
├── scripts/
│   └── dev.mjs                # Starts backend & frontend together
└── package.json               # Root orchestration scripts
```

## Quick Start

1. **Install dependencies** (backend + frontend):
   ```bash
   npm run install:all
   ```

2. **Run both backend and frontend in development**:
   ```bash
   npm run dev
   ```
   - Backend API & WebSocket Gateway: `http://localhost:5000` (`ws://localhost:5000/ws`)
   - Frontend App: `http://localhost:8443`

3. **Build frontend for production**:
   ```bash
   npm run build
   ```

## Backend Endpoints

- `GET /api/health` & `GET /api/twin/health` — Backend & Digital Twin gateway health
- `POST /api/auth/login` & `POST /api/auth/sso/:provider` — Authentication
- `GET /api/fleet/state` & `GET /api/fleet/stream` — Live fleet snapshot & SSE stream
- `POST /api/fleet/alerts/:id/ack` & `DELETE /api/fleet/alerts` — Alert management
- `GET /api/sensors/latest`, `GET /api/sensors/history`, `POST /api/sensors/ingest` — Digital Twin hardware sensor endpoints
- `GET /api/config/device` & `PUT /api/config/device` — Runtime Digital Twin hardware polling/mock config
- `WS /ws` — Real-time Digital Twin telemetry WebSocket stream
- `GET /api/warehouse/pallets`, `POST /api/warehouse/suggest`, `POST /api/warehouse/pallets`, `DELETE /api/warehouse/pallets/:id` — Warehouse cargo loading
- `POST /api/ai/analyze` & `POST /api/ai/chat` — AI safety agent & chat assistant
- `GET /api/analytics`, `GET /api/maintenance`, `GET /api/reports/:type` — Analytics, maintenance & CSV exports
- `GET /api/settings` & `PUT /api/settings` — Platform preferences
