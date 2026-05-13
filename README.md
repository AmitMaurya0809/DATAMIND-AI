# DataMind AI — Conversational BI Dashboard

> Turn natural language into interactive business intelligence dashboards instantly.

## Quick Start (5 minutes)

### Prerequisites
- Node.js 20+ 
- MongoDB (optional — history disabled without it)
- Google Gemini API key (free at [aistudio.google.com](https://aistudio.google.com))

### 1. Clone & Setup
```bash
git clone <your-repo> datamind-ai
cd datamind-ai
```

### 2. Backend
```bash
cd backend
cp .env.example .env
# Edit .env — add your GEMINI_API_KEY
npm install
npm run dev
# ✅ Backend running at http://localhost:4000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
# ✅ Frontend running at http://localhost:5173
```

### 4. Open http://localhost:5173

> **No API key?** App still works in demo mode with mock responses!

---

## Docker Deploy (Production)

```bash
# Set your keys
export GEMINI_API_KEY=your-key-here
export JWT_SECRET=your-secret-here

# Build and run
docker-compose up --build -d

# App live at http://localhost
```

---

## Deploy to Railway (Recommended)

1. Fork this repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Add **MongoDB** plugin
4. Add **Backend** service:
   - Root: `/backend`
   - Start: `npm start`
   - Env vars: `GEMINI_API_KEY`, `MONGO_URI` (from MongoDB plugin), `FRONTEND_URL`
5. Add **Frontend** service:
   - Root: `/frontend`
   - Build: `npm run build`
   - Serve: `npx serve dist`
   - Env: `VITE_API_URL=<backend-railway-url>`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Recharts |
| Backend | Node.js + Express 5 + Socket.io |
| LLM | Google Gemini 1.5 Flash |
| Analytics DB | SQLite (better-sqlite3) |
| Chat History | MongoDB + Mongoose |
| State | Zustand |
| i18n | react-i18next (EN/HI/FR/ES/DE) |
| Deploy | Docker + Nginx |

---

## Features

- ✅ Natural language → SQL → Interactive Charts
- ✅ 5 chart types: Bar, Line, Area, Pie/Donut, Scatter
- ✅ KPI metric cards with smart formatting
- ✅ AI-generated insights and executive summary
- ✅ Follow-up question suggestions
- ✅ Voice input (Web Speech API)
- ✅ CSV file upload (up to 10,000 rows)
- ✅ Chat history in MongoDB
- ✅ Multi-language: English, Hindi, French, Spanish, German
- ✅ SQL query viewer + CSV export
- ✅ Hallucination guard (canAnswer: false)
- ✅ Real-time progress via Socket.io
- ✅ Demo dataset (Sales + Products + HR data)
- ✅ Docker + Nginx production ready

---

## Demo Queries

| Query | Demonstrates |
|-------|-------------|
| "Show monthly sales by region for Q3" | Line chart, GROUP BY, time-series |
| "Compare top 5 products by revenue and units" | Bar chart, JOIN, ranking |
| "Show category share across all regions" | Pie chart, proportions |
| "What's the profit margin trend over months?" | Area chart, calculated metric |
| "Analyze employee performance by department" | Bar chart, HR dataset |

**Follow-up demo:** After query 1, type: *"Now filter only East and West regions"*
— The system passes chat history to Gemini and rerenders with filtered SQL.

---

## Environment Variables

```env
# Backend (.env)
PORT=4000
FRONTEND_URL=http://localhost:5173
GEMINI_API_KEY=AIzaSy...          # From aistudio.google.com (free)
MONGO_URI=mongodb://localhost:27017/datamind
JWT_SECRET=your-secret-key
NODE_ENV=development
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/query` | Submit natural language query |
| POST | `/api/upload` | Upload CSV file |
| GET | `/api/history/sessions` | Get chat sessions |
| GET | `/api/history/sessions/:id` | Get session messages |
| POST | `/api/auth/session` | Create new session |
| GET | `/health` | Health check |

