# 📡 Air-Note

> **Offline-first campus noticeboard & real-time chat — with a one-tap emergency ragging alert system.**
>
> Built for college campuses where the internet is unreliable but the LAN/WiFi works.
> One laptop becomes the server; every device on the network connects instantly — no cloud, no accounts, no internet required.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?logo=socket.io&logoColor=white)
![MUI](https://img.shields.io/badge/MUI-5-007FFF?logo=mui&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

---

## 📑 Table of Contents

- [🎬 Demo](#-demo)
- [✨ Features](#-features)
- [🧱 Tech Stack](#-tech-stack)
- [🏗️ Architecture](#️-architecture)
- [📁 Project Structure](#-project-structure)
- [🚀 Getting Started](#-getting-started)
- [📜 Scripts Reference](#-scripts-reference)
- [📶 Host on Your Campus Network](#-host-on-your-campus-network)
- [🧪 Quick Test Checklist](#-quick-test-checklist)
- [☁️ Deployment](#️-deployment)
- [🧠 Design Decisions](#-design-decisions)
- [🛠️ Troubleshooting](#️-troubleshooting)
- [⚠️ Known Limitations](#️-known-limitations)
- [🗺️ Roadmap](#️-roadmap)
- [👤 Author](#-author)

---

## 🎬 Demo

![Air-Note demo: realtime notice broadcast, private chat, and full-screen emergency alert](docs/demo.gif)

_Notice broadcast → private chat with unread badges → full-screen ragging alert takeover._
_The alert ships with a synthesized siren 🔊 and haptic vibration on mobile — experience it in the live app._

---

## ✨ Features

- 📢 **Realtime Noticeboard** — broadcast text, images, PDFs, or videos (up to 10 MB) to every connected device instantly, with in-app preview before posting
- 💬 **Private Chat** — WhatsApp-style gradient bubbles, timestamps, unread count badges, auto-scroll, and Enter-to-send
- 🚨 **Emergency Ragging Alert (USP)** — one tap broadcasts an unmissable, full-screen takeover to every device on the network: pulsing siren halo rings, edge glow, live "active for" timer, sender identity card, alert queue with acknowledge / dismiss-all, and `Esc` shortcut
- 🔊 **100% Offline Siren** — audio is synthesized at runtime with the Web Audio API (oscillator + LFO sweep). Zero audio files, zero internet dependency
- 📳 **Haptic Feedback** — supported mobile devices physically vibrate while an emergency alert is active
- 🌌 **Midnight Glass UI** — dark glassmorphism theme, mesh-gradient backdrop, boutique typography, skeleton loaders, and crafted empty states
- 🟢 **Live Connection Status** — pulsing Live/Offline indicator in the topbar with automatic socket reconnection
- 🔕 **Sound Controls** — global mute toggle, persisted in `localStorage`
- 📱 **Fully Responsive** — adaptive drawer, compact mobile topbar, fluid grid layout
- 🌐 **LAN-ready by design** — the socket URL auto-derives from the serving origin, so any device on the network connects with zero configuration

---

## 🧱 Tech Stack

| Layer    | Technology                                                               |
| -------- | ------------------------------------------------------------------------ |
| Frontend | React 18 (Create React App), Material-UI 5, Emotion                      |
| Realtime | Socket.IO client (WebSocket with HTTP polling fallback)                  |
| Backend  | Node.js, Express, Socket.IO                                              |
| Styling  | Custom MUI theme — glassmorphism, keyframe animations, styled-components |
| Audio    | Web Audio API (oscillator-based siren synthesis)                         |
| Tooling  | concurrently, nodemon, ESLint                                            |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    A[Browser A — React SPA] <-->|Socket.IO| S[Express + Socket.IO Server]
    B[Browser B — React SPA] <-->|Socket.IO| S
    C[Phone on Campus LAN] <-->|Socket.IO| S
    S -->|serves| Build[client/build — production bundle]
```

A single Node process serves both the compiled React application and the Socket.IO realtime hub. Because clients connect to the **same origin** that served them, the app behaves identically on `localhost`, LAN IPs, and HTTPS deployments — no per-environment socket configuration needed.

### Socket.IO Event Contract

| Event               | Direction        | Purpose                                         |
| ------------------- | ---------------- | ----------------------------------------------- |
| `authenticate`      | client → server  | Join the network with display name + student ID |
| `userList`          | server → clients | Live roster of connected users                  |
| `send_notice`       | client → server  | Submit a notice (text and/or base64 attachment) |
| `new_notice`        | server → clients | Broadcast a notice to everyone                  |
| `syncNotices`       | server → client  | Replay notice history on join                   |
| `private_message`   | client → server  | Send a 1:1 chat message                         |
| `new_message`       | server → clients | Deliver a chat message to both parties          |
| `ragging_alert`     | client → server  | Trigger an emergency broadcast                  |
| `new_ragging_alert` | server → clients | Full-screen takeover on every device            |

---

## 📁 Project Structure

```text
Air-Note/
├── client/                 # React frontend (Create React App)
│   ├── build/              # Compiled production bundle (served by Express)
│   ├── public/             # Static assets, fonts, manifest
│   ├── src/
│   │   ├── App.js          # UI, socket logic, audio engine
│   │   └── index.js        # Midnight Glass MUI theme (single source of truth)
│   └── package.json        # Frontend dependencies
├── docs/                   # Demo assets (GIF, screenshots)
├── uploads/                # Runtime attachment directory (auto-created)
├── server.js               # Express + Socket.IO server
├── package.json            # Backend dependencies & orchestration scripts
├── .env                    # Local config (gitignored — never committed)
└── README.md
```

---

## 🚀 Getting Started

**Prerequisites:** Node.js 18+, npm 9+, Git

```bash
# 1. Clone the repository
git clone https://github.com/AdityaSharma1343/Air-Note.git
cd Air-Note

# 2. Install backend dependencies (root)
npm install

# 3. Install frontend dependencies
npm install --prefix client
```

Create a `.env` file in the project root:

```env
PORT=3001
```

**Development mode** (hot reload, both servers in one terminal):

```bash
npm run dev:full
```

Frontend on `http://localhost:3000`, backend on `http://localhost:3001`. The client automatically targets the backend hostname in dev mode.

**Production mode** (fresh build + single server — the demo command):

```bash
npm run start:prod
```

Open `http://localhost:3001`.

---

## 📜 Scripts Reference

| Script                 | Runs where | What it does                                                    |
| ---------------------- | ---------- | --------------------------------------------------------------- |
| `npm start`            | root       | Starts the Express + Socket.IO server (serves `client/build`)   |
| `npm run dev`          | root       | Same, with nodemon auto-restart on server changes               |
| `npm run client`       | root       | Starts the React dev server on port 3000                        |
| `npm run dev:full`     | root       | Backend + frontend together via `concurrently`                  |
| `npm run build:client` | root       | Compiles the React app into `client/build`                      |
| `npm run start:prod`   | root       | **Fresh build + server start — one command, always up to date** |

---

## 📶 Host on Your Campus Network

This is where Air-Note shines — the entire app runs offline on your LAN.

1. Start the app: `npm run start:prod`
2. Find your LAN IP: `ipconfig` → **IPv4 Address** (e.g. `192.168.1.7`)
3. Allow the port through Windows Firewall (Admin PowerShell, private networks only):

   ```powershell
   netsh advfirewall firewall add rule name="Airnote LAN TCP 3001" dir=in action=allow protocol=TCP localport=3001 profile=private
   ```

4. Any device on the same WiFi opens `http://192.168.1.7:3001` — done. No installs, no configuration.

> **College WiFi blocking device-to-device traffic?** Enable your laptop's **Mobile Hotspot** (Settings → Network & Internet → Mobile hotspot), connect phones to it, and use the hotspot IP (usually `192.168.137.1`).

Remove the firewall rule later with:

```powershell
netsh advfirewall firewall delete rule name="Airnote LAN TCP 3001"
```

---

## 🧪 Quick Test Checklist

- [ ] Two browser windows (one incognito) logged in with **different IDs**
- [ ] Notice posted in window 1 appears instantly in window 2
- [ ] Private chat delivers with bubbles, timestamps, and unread badges
- [ ] **Ragging Alert → Broadcast** triggers the full-screen takeover + siren on the other window
- [ ] `Acknowledge` clears the queue; `Esc` works; sender sees only a confirmation toast
- [ ] Kill the server → topbar flips to 🔴 **Offline**; restart → auto-reconnects to 🟢 **Live**

---

## ☁️ Deployment

Air-Note needs a **persistent WebSocket server**, so serverless platforms (Vercel/Netlify functions) cannot host the backend. Recommended: **Render** (free tier supports WebSockets).

1. Push the repo to GitHub
2. Render → **New → Web Service** → select repo
3. Build command: `npm install && npm install --prefix client && npm run build:client`
4. Start command: `node server.js`
5. Env var: `GENERATE_SOURCEMAP=false`
6. Deploy → your app is live at `https://<service>.onrender.com`

**Free-tier note:** the instance sleeps after ~15 minutes of inactivity. Keep it awake with a free uptime monitor (UptimeRobot / cron-job.org) pinging the URL every 5 minutes.

> 💡 **Resume strategy:** the repo's demo GIF above is the recruiter-facing experience — zero cold starts, zero waiting. The live link is the bonus.

---

## 🧠 Design Decisions

- **Two `package.json` files** — deliberate client/server separation: independent dependency trees, isolated tooling (CRA vs Express), and clean deploy boundaries. Industry-standard monorepo-lite layout.
- **In-memory state** — zero-setup is the product. A campus LAN demo must work with no database install, no migrations, no credentials. Persistence is a documented roadmap item, not an oversight.
- **Synthesized siren (Web Audio API)** — an emergency system cannot depend on asset downloads or internet access. Oscillator-based synthesis guarantees the alert sounds even fully offline.
- **Same-origin socket derivation** — one code path serves localhost, LAN IPs, and HTTPS deployments. No hardcoded URLs, no per-environment builds.
- **Base64 attachments over sockets** — optimal for demo scale (≤10 MB). The tradeoff (memory + payload size) is acknowledged; disk/object storage is the documented production path.
- **Theme as single source of truth** — all glassmorphism, typography, and component overrides live in `client/src/index.js`, keeping `App.js` purely structural.

---

## 🛠️ Troubleshooting

| Symptom                         | Cause                            | Fix                                                                                                     |
| ------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `EADDRINUSE :::3001`            | Port already in use              | Change `PORT` in `.env`, or kill the process: `netstat -ano \| findstr :3001` → `taskkill /PID <id> /F` |
| Old UI at `:3001`               | Stale production build           | Run `npm run start:prod`, then hard-refresh (`Ctrl + Shift + R`)                                        |
| Chat dead on `:3000`            | Dev socket mis-targeting         | Restart the dev server; the hostname-derived URL handles it automatically                               |
| Works on laptop, not on phone   | Firewall / WiFi client isolation | Add the firewall rule above, or switch to Mobile Hotspot                                                |
| No siren sound                  | Browser autoplay policy          | Interact once (the login click unlocks audio); check the 🔊 toggle in the topbar                        |
| Browserslist warning at startup | Stale `caniuse-lite` data        | Harmless; optionally run `npx update-browserslist-db@latest`                                            |

---

## ⚠️ Known Limitations

- State is **in-memory** — notices, chats, and alerts reset on server restart
- Identity is **self-declared** (name + student ID) — appropriate for a trusted campus LAN, not public production
- Attachments travel as **base64 over sockets** — fine at demo scale; disk/object storage is the production approach
- Free-tier cloud hosting introduces cold starts (mitigated with uptime monitoring)

---

## 🗺️ Roadmap

- [ ] SQLite persistence for notices, chats & alert history
- [ ] Authenticated sessions (JWT) with role-based moderation
- [ ] Disk-based file storage with streamed delivery
- [ ] PWA install + offline caching (IndexedDB)
- [ ] Alert acknowledgement receipts (see who has responded)
- [ ] Always-on cloud hosting

---

## 👤 Author

**Aditya Sharma** — Final-year major project

[![GitHub](https://img.shields.io/badge/GitHub-AdityaSharma1343-181717?logo=github)](https://github.com/AdityaSharma1343)

Built with ❤️ for campuses that deserve safer, faster communication.

---

## 📄 License

MIT © Aditya Sharma — free to use, modify, and learn from.
