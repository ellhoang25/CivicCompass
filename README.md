# 🏛️ Smart Citizen Service Agent

An AI virtual assistant that helps citizens navigate government services, answer questions about food, housing, and unemployment assistance, and submit requests or complaints, built with **FastAPI**, **LangGraph**, and **React**.
A submission for the IBM SkillsBuild AI Experiential Learning lab with IBM Bob

---

## ✨ Features

| Feature | Description |
|---|---|
| 🤖 **LangGraph Rect Agent** | Multi-step reasoning with tool-calling loop |
| 🍽️ **SNAP Eligibility Check** | Food assistance based on FPL thresholds |
| 💼 **Unemployment Insurance** | UI eligibility based on work history & separation reason |
| 🏠 **Section 8 / Housing Voucher** | Housing assistance based on AMI thresholds |
| 💬 **Conversational Memory** | Context maintained across a session |
| ⚡ **Suggested Follow-ups** | Dynamically generated contextual action chips |
| 📱 **Responsive Chatbox UI** | Clean, accessible React interface |

---

## 🗂️ Project Structure

```
smart-citizen-agent/
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   │   └── citizen_agent.py    # LangGraph agent graph + run_agent()
│   │   ├── tools/
│   │   │   ├── citizen_tools.py    # LangChain @tool definitions
│   │   │   └── benefit_data.py     # FPL, SNAP, benefit lookup data
│   │   ├── models/
│   │   │   └── schemas.py          # Pydantic request/response models
│   │   ├── routes/
│   │   │   ├── chat.py             # POST /api/chat
│   │   │   └── health.py           # GET /api/health
│   │   └── main.py                 # FastAPI app + CORS
│   ├── tests/
│   │   └── test_tools.py           # Unit tests (no LLM required)
│   ├── run.py                      # Uvicorn entry point
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatMessage.tsx     # Message bubble component
│   │   │   └── ChatMessage.css
│   │   ├── hooks/
│   │   │   └── useChat.ts          # Chat state management hook
│   │   ├── services/
│   │   │   └── api.ts              # API client
│   │   ├── App.tsx                 # Main app component
│   │   ├── App.css
│   │   └── index.tsx
│   ├── public/
│   │   └── index.html
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- An OpenAI API key (GPT-4o recommended)

### 1. Backend

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# Start the API server
python run.py
# → http://localhost:8000
# → Swagger docs: http://localhost:8000/docs
```

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm start
# → http://localhost:3000
```

### 3. Run Tests

```bash
cd backend
pytest
```

---

## 🐳 Docker Compose

```bash
# From project root
docker-compose up --build
```

Starts both backend (`:8000`) and frontend (`:3000`).

---

## 🧠 Architecture

```
User (Browser)
     │  HTTP POST /api/chat
     ▼
FastAPI (chat.py route)
     │
     ▼
LangGraph ReAct Agent (citizen_agent.py)
     │
     ├─► check_snap_eligibility       (FPL + SNAP allotment logic)
     ├─► check_unemployment_eligibility (work history heuristics)
     ├─► check_housing_assistance_eligibility (AMI thresholds)
     └─► get_benefit_overview          (plain-language summaries)
           │
           ▼
     Tool results injected back into agent
           │
           ▼
     Final natural-language response → citizen
```

The agent uses a **ReAct (Reason + Act)** loop via LangGraph:
1. **Reason** — LLM decides which tool(s) to call based on the citizen's question
2. **Act** — Tools run and return structured results
3. **Observe** — LLM synthesizes results into a compassionate, actionable reply
4. **Loop** — Repeats until no more tool calls are needed

---

## 🔐 Configuration

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | — | **Required.** Your OpenAI API key |
| `OPENAI_MODEL` | `gpt-4o` | LLM model to use |
| `APP_ENV` | `development` | Environment name |
| `CORS_ORIGINS` | `http://localhost:3000` | Allowed frontend origins |

---

## ⚠️ Disclaimer

This assistant provides **informational guidance only** — not legal or financial advice.
Actual eligibility is determined by the relevant government agency. Always direct
citizens to [benefits.gov](https://www.benefits.gov) or their local office for official determinations.
