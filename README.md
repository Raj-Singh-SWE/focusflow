# FocusFlow v2.0

Offline-first, zero-latency productivity studio built with **React**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Dexie (IndexedDB)**, **Zustand**, **Web Workers**, and the **Web Audio API**.

## Features

- **Off-Thread Pomodoro Timer:** Millisecond-precise countdown running in a dedicated Web Worker (`src/core/timer.worker.ts`) with customizable durations for Focus, Short Break, and Long Break.
- **Tasks & Flow AI Breakdown:** Local-first task queue persisted in IndexedDB (`FocusFlowDB_v2`) with tags, target pinning, interactive subtasks, and one-click Flow AI micro-step decomposition.
- **Web Audio Soundscapes:** Zero-asset synthesized ambient audio (**White Noise**, **Brown Noise**, **Soft Rain**) with independent play/pause and volume controls that persist across tabs.
- **Analytics & Local DB Inspector:** Real-time Focus Hours, Completed Sessions, Active Streak, Weekly Focus Time bar chart, and live IndexedDB table counts (`tasks`, `focusSessions`, `outbox`).
- **Offline-First Outbox & Network Simulator:** Toggle between `ONLINE` and `OFFLINE MODE` in the header to queue mutations in IndexedDB and flush them when back online.
- **Zen Shield & Distraction Shield:** Fullscreen focus mode with configurable distracting app/site alerts on tab or window switch.
- **Google Sign-In:** Client-side Google Identity Services (`VITE_GOOGLE_CLIENT_ID`) with a local demo Google account fallback when no Client ID is configured.

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Type-check (`tsc -b`) and build production bundle (`vite build`)
- `npm run lint` — Run `oxlint .`
- `npm run preview` — Preview production build locally

## Google OAuth Setup (Optional)

1. Create an **OAuth 2.0 Web Client ID** in Google Cloud Console and add your app origin(s) (e.g., `http://localhost:5173`, `http://localhost:4173`, or your deployed `https://` URL) to **Authorized JavaScript origins**.
2. Copy `.env.example` to `.env` and set:
   ```env
   VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   ```
3. Rebuild (`npm run build`) so Vite embeds the environment variable.
