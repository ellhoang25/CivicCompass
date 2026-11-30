# Smart Citizen Service Agent

> An AI virtual assistant built with **FastAPI**, **LangGraph**, and **React** — a submission for the IBM SkillsBuild AI Experiential Learning lab.

---

## The Problem

Millions of Americans struggle to access government benefits they're entitled to — programs like SNAP (food assistance), Unemployment Insurance, and Section 8 housing. The process is fragmented across dozens of agencies, buried in jargon-heavy websites, and requires citizens to know the right questions to ask before they can even get started.

This matters because a missed benefit isn't just an inconvenience — it can mean food insecurity, housing instability, or financial ruin. Studies show that billions of dollars in eligible benefits go unclaimed each year simply because people don't know they qualify or don't know how to apply.

---

## User Target

**Who:** Low-to-moderate income individuals and families navigating a sudden life change — job loss, housing crisis, or financial hardship.

**Pain points:**
- Don't know which programs they're eligible for
- Overwhelmed by complex government websites and eligibility rules
- No single place to get a straight answer across multiple programs
- Can't afford professional guidance (lawyers, social workers)

**Why current solutions fall short:**  
Government websites are siloed by agency and require users to already know which program to look for. Generic chatbots lack the domain knowledge to give accurate, personalized eligibility guidance. Human caseworkers are under-resourced and have long wait times.

---

## The Solution

A conversational AI agent that acts as a knowledgeable, compassionate guide — helping citizens figure out which government benefits they may qualify for in plain English, in one conversation.

The citizen describes their situation (income, household size, work history), and the agent:
1. Checks eligibility across SNAP, Unemployment Insurance, and Section 8 housing in real time
2. Explains the results in simple, actionable language
3. Suggests follow-up questions to uncover additional assistance

The agent uses a **ReAct (Reason + Act)** loop — it reasons about what the citizen needs, calls the right eligibility tools, then synthesizes the results into a clear, compassionate response. Conversational memory keeps context across the session so citizens don't have to repeat themselves.

---

## Architectural Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     Citizen (Browser)                   │
│                   React Chat Interface                  │
└───────────────────────────┬─────────────────────────────┘
                            │  HTTP POST /api/chat
                            ▼
┌─────────────────────────────────────────────────────────┐
│                  FastAPI Backend                         │
│              (chat route + CORS guard)                  │
└───────────────────────────┬─────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────┐
│            LangGraph ReAct Agent (GPT-4o)               │
│                                                         │
│   1. REASON  — LLM reads citizen message + history      │
│   2. ACT     — calls one or more eligibility tools      │
│   3. OBSERVE — LLM reads tool results                   │
│   4. RESPOND — returns plain-language reply             │
│                                                         │
│  ┌──────────────────────────────────────────────────┐   │
│  │                 Eligibility Tools                │   │
│  │  • check_snap_eligibility      (FPL thresholds)  │   │
│  │  • check_unemployment_eligibility (work history) │   │
│  │  • check_housing_eligibility   (AMI thresholds)  │   │
│  │  • get_benefit_overview        (plain summaries) │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

**Responsible AI safeguards:**

| Concern | How it's addressed |
|---|---|
| Accuracy | Eligibility logic is rule-based (FPL / AMI thresholds), not generated — the LLM only summarizes, never invents numbers |
| No legal advice | Every response includes a disclaimer directing citizens to official agencies for final determinations |
| Privacy | No personally identifiable information is stored; session data lives only in memory for the duration of the conversation |
| Transparency | Citizens are always told they're speaking with an AI assistant |

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- OpenAI API key

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env   # add your OPENAI_API_KEY
python run.py          # → http://localhost:8000
```

### Frontend
```bash
cd frontend
npm install
npm start              # → http://localhost:3000
```

### Docker (optional)
```bash
docker-compose up --build
```

---

> **Disclaimer:** This assistant provides informational guidance only — not legal or financial advice. Actual eligibility is determined by the relevant government agency. Always direct citizens to [benefits.gov](https://www.benefits.gov) or their local office for official determinations.
