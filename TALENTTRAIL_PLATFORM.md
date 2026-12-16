# TalentTrail — Aurora Intelligence Career Platform (`client/` + `server/`)

TalentTrail is a full-stack AI-powered career intelligence platform built with React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, GSAP, Three.js / React Three Fiber, Recharts, Zustand, React Query, Node.js, Express, Mongoose / MongoDB, JWT, Cloudinary, Gemini API, and OpenAI API.

## Quick Start (Local Development)

### 1. Start the Express + MongoDB Backend
```powershell
cd server
npm install
npm run dev
```
- Runs on `http://localhost:5000`
- Automatically uses `MONGODB_URI` if set in `server/.env`, or seamlessly spins up an in-memory MongoDB (`MongoMemoryServer`) with seeded careers, skill tree nodes, quests, opportunities, courses, and sandbox accounts:
  - **Demo Student**: `alex@talenttrail.ai` / `TalentTrail2026!`
  - **Demo Admin**: `admin@talenttrail.ai` / `AdminTrail2026!`

### 2. Start the React 19 + TypeScript Frontend
```powershell
cd client
npm install
npm run dev
```
- Runs on `http://localhost:5173` (proxies `/api` to `http://localhost:5000`)

## Environment Variables
Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env` to configure:
- `MONGODB_URI` (MongoDB Atlas connection string)
- `GEMINI_API_KEY` and/or `OPENAI_API_KEY` (optional — intelligent personalized fallback runs automatically when unset)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `GOOGLE_CLIENT_ID`, `GITHUB_CLIENT_ID`, `SMTP_*`

## Deployment
- **Vercel (Frontend)**: `client/vercel.json`
- **Render (Full Stack Blueprint)**: `render.yaml`
- **Railway (Backend)**: `server/railway.json`

