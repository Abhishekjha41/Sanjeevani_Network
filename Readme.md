<div align="center">

![Sanjeevani Network](./Cover-image.png)

# 🩺 Sanjeevani Network

### A decentralized, real-time healthcare resource-sharing & community-support platform

**Developed at the Microsoft Intern Celebration Hackathon · Team Sanjeevani**

[![Made with React](https://img.shields.io/badge/React-19-149A66?logo=react&logoColor=white)](#)
[![Vite](https://img.shields.io/badge/Vite-8-149A66?logo=vite&logoColor=white)](#)
[![Node](https://img.shields.io/badge/Node-Express%20%2B%20Socket.IO-149A66?logo=node.js&logoColor=white)](#)
[![Python](https://img.shields.io/badge/Python-FastAPI%20%2B%20scikit--learn-149A66?logo=python&logoColor=white)](#)

</div>

---

## 💡 The Problem

In an emergency, lives are lost not because help doesn't exist — but because **need and help can't find each other in time**. Hospitals, blood banks, NGOs and volunteers operate in silos with **fragmented access, communication gaps, and resource scarcity**. A family searching for an O-negative unit or an ICU bed at 2 AM is left calling dozens of numbers, one by one.

## 🌐 Our Solution

**Sanjeevani** (Sanskrit for *“life-giving”*) is an **integrated, location-aware network** that connects every healthcare stakeholder on a single live map and routes resources to where they're needed — instantly.

> One network. Every life connected.

---

## ✨ Key Features

| Feature | What it does |
| --- | --- |
| 🗺️ **Live Resource Map** | Real-time map of hospitals, blood banks & NGOs across India with live stock at each node. |
| 🩸 **Real-time Inventory** | Network-wide blood (by type), ICU/general/ventilator beds, oxygen and medicines — updated live over WebSockets. Smart-request routes you to the **nearest facility with stock**. |
| 🚨 **Emergency Alert System** | Broadcast an SOS network-wide; it instantly **auto-matches the best nearby verified volunteers**. |
| 🤝 **Verified Volunteer Matching** | An AI scorer ranks responders by **proximity, skill relevance, availability and reputation**. |
| 💬 **Community Forum & Support** | Request help, offer spare resources, and join support groups — filtered by request / offer / support. |
| 🧠 **AI Resource Prediction** | A Python **scikit-learn** service forecasts 7-day demand with a confidence band and a **shortage-risk score**, so partners stock up *before* a crisis. |

Everything updates **in real time** — open two browser windows and watch alerts, inventory and stats sync live.

---

## 🏗️ Architecture

```
┌──────────────────┐      REST + WebSocket      ┌──────────────────┐      REST       ┌────────────────────┐
│  client (React)  │ ◀────────────────────────▶ │  server (Node)   │ ◀─────────────▶ │   ai (FastAPI)     │
│  Vite · TS · TW  │   /api  ·  socket.io       │ Express·Socket.IO │  /predict /match│ scikit-learn·numpy │
│  Leaflet·Recharts│                            │  live sim engine  │                 │  Ridge forecasting │
│   :5173          │                            │      :4000        │                 │      :5001         │
└──────────────────┘                            └──────────────────┘                 └────────────────────┘
```

- **`client/`** — React 19 + Vite + TypeScript + TailwindCSS, with **Leaflet** maps, **Recharts** forecasts and **Framer Motion** animations. Talks to the server over REST and a live **Socket.IO** channel.
- **`server/`** — Node + Express + **Socket.IO**. Holds an in-memory network of 20 facilities + 15 volunteers seeded with realistic Indian data, plus a **live simulation engine** that nudges inventory and emits emergencies so the demo feels alive. Proxies AI calls with a graceful in-process fallback.
- **`ai/`** — Python **FastAPI** microservice. `/predict` runs **Ridge regression** over trend + weekly-seasonality features for demand forecasting; `/match` scores volunteers with a proximity-decay + skill-overlap model.

> 💪 **Resilient by design:** if the Python AI service is offline, the Node gateway transparently falls back to built-in heuristics, so the platform never goes dark.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** — `winget install OpenJS.NodeJS.LTS`
- **Python 3.10+** — `winget install Python.Python.3.12`

### One-command run (Windows / PowerShell)

```powershell
# from the repo root, after a first-time install (see below)
./start.ps1      # launches AI + server + client
./stop.ps1       # stops everything
```

Then open **http://localhost:5173** 🎉

### First-time install

```powershell
# 1. Web client
cd client
npm install

# 2. Realtime server
cd ../server
npm install

# 3. AI service (creates a virtualenv)
cd ../ai
python -m venv .venv
./.venv/Scripts/python -m pip install -r requirements.txt
```

### Run manually (three terminals)

```powershell
# Terminal 1 — AI service
cd ai;     ./.venv/Scripts/python -m uvicorn main:app --port 5001

# Terminal 2 — realtime server
cd server; npm start

# Terminal 3 — web client
cd client; npm run dev
```

| Service | URL |
| --- | --- |
| 🌐 Web app | http://localhost:5173 |
| 🔌 API + WebSocket | http://localhost:4000 |
| 🧠 AI docs (Swagger) | http://127.0.0.1:5001/docs |

---

## 🔗 API Overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET`  | `/api/stats` | Aggregate live network stats |
| `GET`  | `/api/facilities` | All facilities + inventory + geo |
| `GET`  | `/api/inventory` | Network-wide aggregated stock |
| `POST` | `/api/request` | Route a resource request to the nearest stocked facility |
| `GET`  | `/api/alerts` · `POST /api/alerts` | List / raise emergency alerts (auto-matches volunteers) |
| `POST` | `/api/alerts/:id/resolve` | Resolve an alert |
| `GET`  | `/api/volunteers` · `POST /api/match` | Roster / AI volunteer matching |
| `GET`  | `/api/forum` · `POST /api/forum` | Community posts |
| `GET`  | `/api/predict/:resource` | 7-day AI demand forecast (`blood`/`beds`/`oxygen`/`medicines`) |

**Realtime events** (Socket.IO): `stats:update`, `inventory:tick`, `alert:new`, `alert:update`, `forum:new`, `forum:update`.

---

## 🎯 Project Impact

- ❤️ **Lives saved** — nearest-resource routing turns an hours-long phone hunt into a one-tap match.
- ⏱️ **Reduced response time** — instant, geo-aware volunteer dispatch.
- 🧠 **Predictive readiness** — AI flags shortages days ahead.
- 🤝 **Empowered communities** — a forum where neighbours help neighbours.

---

## 🛠️ Tech Stack

**Frontend:** React 19 · Vite · TypeScript · TailwindCSS · Leaflet · Recharts · Framer Motion · Socket.IO client
**Backend:** Node.js · Express · Socket.IO
**AI:** Python · FastAPI · scikit-learn · NumPy

---

<div align="center">

**Team Sanjeevani** — built with ❤️ for the Microsoft Intern Celebration Hackathon

</div>
