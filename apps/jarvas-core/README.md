# JARVAS

Circuit Board AI Agent Connect — unified JARVAS family monorepo.

The **JARVAS core app** (this root) is deployed to https://jarvas-three.vercel.app.
All JARVAS-family components live in this single repository:

```
/                 → JARVAS core app (React SPA, deployed by Vercel)
/jarvis-os/       → JARVIS-OS app (AI Studio applet: 3D neural core, satellite
                    mesh, biometric sync, maps & Gemini; served at /jarvis-os/)
/satellite/       → JARVIS Desktop Satellite agents (Wayland FastAPI services
                    for screenshot / click / type / move desktop control)
```

## Build & deploy

`npm run build` produces a single `dist/` containing both web apps:

1. `vite build` — builds the root JARVAS app into `dist/`
2. installs `jarvis-os/` dependencies and builds it with base `/jarvis-os/`
   into `dist/jarvis-os/`

Vercel serves `dist/`; `vercel.json` rewrites unknown paths to the matching
SPA entry (`/jarvis-os/*` → `jarvis-os/index.html`, everything else → root
`index.html`) so deep links and page refreshes work.

## Running locally

```bash
# JARVAS core app
npm install && npm run dev

# JARVIS-OS applet (Express + Gemini; needs GEMINI_API_KEY etc. — see jarvis-os/.env.example)
cd jarvis-os && npm install && npm run dev

# Desktop satellite (Wayland host with grim/ydotool; see satellite/README.md)
cd satellite && uvicorn satellite_pyautogui:app --host 0.0.0.0 --port 8001
```

## Security

- No secrets are committed: the JARVIS-OS applet reads `GEMINI_API_KEY`,
  `VITE_GOOGLE_MAPS_API_KEY`, and `APP_URL` from the environment at runtime
  (see `jarvis-os/.env.example`).
- The satellite services control the local desktop — bind them to localhost or
  put them behind authentication before exposing them on any network.
