# FeedbackIQ — AI-Powered User Feedback Synthesizer

FeedbackIQ is an intelligent customer feedback analytics platform that collects customer opinions from CSV exports (support tickets, surveys, app reviews, website feedback), synthesizes sentiment and recurring problems with **Groq AI**, remembers historical context across reporting periods using **Hindsight Persistent Memory**, tracks improvement tasks in **SQLite**, and turns insights into prioritized business actions.

---

## Architecture & Tech Stack

### Frontend (`frontend/`)
- **React 18 + Vite** with **React Router v6**
- **Recharts** for interactive area, line, donut, and horizontal bar charts
- **Lucide React** for clean UI iconography
- Modular design tokens (`#4F46E5` primary, `#111827` dark navy sidebar, `#F8FAFC` light canvas, `#16A34A` positive, `#EF4444` negative, `#F59E0B` neutral)

### Backend (`backend/` + root entrypoints)
- **FastAPI + Uvicorn** REST API (`app.py` -> `backend/app.py`)
- **SQLite** (`feedbackiq.db`) for structured users, datasets, feedback records, analysis results, ranked issues, recommendations, actions, and memory logs
- **Pandas** for flexible CSV parsing, auto-detection, custom column mapping, and date normalization
- **Groq SDK** for batched structured-JSON feedback classification and grounded business recommendations
- **Hindsight SDK (`hindsight-client`)** for persistent `retain`, `recall`, and `reflect` memory operations
- **bcrypt + PyJWT** for secure password hashing and bearer-token authentication

---

## Local Setup in VS Code

### 1. Configure Environment Variables
Add your credentials to the existing `.env` file in the project root (see `.env.example` for all keys):

```env
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.3-70b-versatile
HINDSIGHT_API_URL=http://localhost:8888
HINDSIGHT_API_KEY=
HINDSIGHT_BANK_ID=feedbackiq-memory
JWT_SECRET=replace-with-random-secret
```

> Note: If `GROQ_API_KEY` is omitted, FeedbackIQ still runs authentication, CSV upload, SQLite volume/historical analytics, and Action Tracking, and clearly reports when AI analysis requires a Groq key. Similarly, if the Hindsight server is not running, FeedbackIQ reports the exact connection status and falls back gracefully to SQLite memory logs without fabricating Hindsight storage.

### 2. Run the Backend (Terminal 1)

```powershell
cd C:\Users\Admin\Desktop\java\FeedbackIQ
.\.venv\Scripts\python.exe -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload
```

API docs will be available at `http://127.0.0.1:8000/docs`.

### 3. Run the Frontend (Terminal 2)

```powershell
cd C:\Users\Admin\Desktop\java\FeedbackIQ\frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://127.0.0.1:5173` in your browser.

---

## Hackathon Demo Workflow (Step-by-Step)

1. **Authentication (`/signup` & `/login`)**
   - Create a workspace account on `/signup` (or sign in on `/login`) to demonstrate bcrypt-hashed authentication and protected routes.
2. **Upload Real CSV Feedback (`/upload`)**
   - Drag and drop the included `sample_feedback.csv` (16 multi-source, multi-month records).
   - Show the **6-row CSV preview** and **flexible column mapping** (works even if column names differ).
   - Click **Validate & Upload CSV**, then click **Run AI Analysis Now** to run batched Groq AI synthesis.
   - *(Optional)* You can also load the 34-row multi-month demo dataset from the Dashboard empty state or **Settings** (`Sample Demo Data Active` badge clearly distinguishes sample data from user-uploaded data).
3. **Executive Dashboard (`/dashboard`)**
   - Walk through all 6 core modules on one screen:
     1. **Total Feedback** KPIs, period delta, source breakdown, and volume trend area chart.
     2. **Sentiment Summary** donut chart (Green/Amber/Red) and AI sentiment note.
     3. **Most Repeated Issues** ranked Top 5 — click any issue row to inspect verbatim customer quotes in a modal.
     4. **Historical Comparison** current vs previous period curve and percentage shifts.
     5. **Trend & Memory Signals** showing rising, improving, and emerging issues.
     6. **Action Tracking** quick task cards with one-click status cycling.
4. **Deep-Dive Analytics (`/sentiment`, `/issues`, `/historical`, `/trends`)**
   - On **Issue Ranking**, inspect grounded business recommendations and click **Convert to Action** to turn an AI recommendation directly into a tracked task.
   - On **Trend Analysis**, highlight the separation between deterministic SQLite timestamp calculations and AI-generated narrative summaries.
5. **Action Tracking (`/actions`)**
   - Filter tasks by priority or status, edit assignee/due date, and mark a task **Completed** (automatically retained into Hindsight memory).
6. **AI Insights & Persistent Memory (`/insights`)**
   - Demonstrate **Retain**, **Recall**, and **Reflect**.
   - Ask questions in **Memory Chat**, such as:
     - *"What were our most common issues last month?"*
     - *"Which customer problems are recurring?"*
     - *"Did customer sentiment improve?"*
     - *"Which issues remain unresolved?"*
7. **Settings & Responsiveness (`/settings`)**
   - Update user profile/preferences or reset demo data, and resize the browser to mobile width to showcase the responsive drawer sidebar.

---

## REST API Endpoints

| Area | Endpoints |
| :--- | :--- |
| **Auth** | `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password` |
| **Feedback** | `POST /api/feedback/upload`, `POST /api/feedback/sample`, `GET /api/feedback`, `GET /api/feedback/{feedback_id}`, `DELETE /api/feedback/clear` |
| **Dashboard & Analytics** | `GET /api/dashboard/summary`, `GET /api/sentiment/summary`, `GET /api/issues`, `GET /api/issues/ranking`, `GET /api/historical/comparison`, `GET /api/trends` |
| **AI Analysis** | `POST /api/analysis/run`, `GET /api/analysis/results` |
| **Action Tracking** | `GET /api/actions`, `POST /api/actions`, `PUT /api/actions/{action_id}`, `DELETE /api/actions/{action_id}` |
| **Hindsight Memory** | `GET /api/memory/insights`, `POST /api/memory/retain`, `POST /api/memory/recall`, `POST /api/memory/reflect`, `POST /api/memory/chat` |
| **Health** | `GET /api/health` |
