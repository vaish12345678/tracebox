# TraceBox Frontend (`client/`)

React, Vite, Tailwind CSS, React Router, Axios, and Socket.IO Client frontend for the **TraceBox** webhook inspection, debugging, and forwarding platform.

## Prerequisites
- Node.js 18.18+
- TraceBox backend (`server/`) running locally or remotely

## Quick Start
```bash
cd client
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

The app starts at `http://localhost:5173`.

## Environment Variables
| Variable | Purpose | Default |
| --- | --- | --- |
| `VITE_API_URL` | Base URL of the TraceBox Express server | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Base URL for Socket.IO connections | Same as `VITE_API_URL` |

## Features
- JWT authentication (register, login, logout, protected routes) with token held securely in memory.
- Real-time webhook updates via authenticated Socket.IO user rooms.
- Dark and light theme toggle persisted locally.
- Dashboard with live counters, 7-day request activity chart, and recent requests.
- Endpoint management with generated webhook URLs, copy buttons, cURL test snippets, and forwarding toggles.
- Split-pane request inspector with Overview, redacted Headers, Query, formatted Body, Response, and Delivery Attempts tabs.
- One-click manual request replay recorded separately from original capture data.
