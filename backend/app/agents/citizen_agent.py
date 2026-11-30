"""
LangGraph-powered citizen service agent.
Implements a ReAct-style agent with tool-calling loop.

Supports three LLM providers, selected by the LLM_PROVIDER env var:
  - openai  (default) — requires OPENAI_API_KEY
  - groq             — requires GROQ_API_KEY  (free tier available)
  - gemini           — requires GOOGLE_API_KEY (free tier available)

Compatible with langgraph 1.x (no ToolNode — uses manual tool execution loop).
"""

from langchain_core.messages import HumanMessage, SystemMessage, AIMessage, ToolMessage
from langchain_core.tools import BaseTool
from langgraph.graph import StateGraph, END, MessagesState, START, add_messages
from typing import Annotated, AsyncIterator
import json
import os

from app.tools.citizen_tools import (
    check_snap_eligibility,
    check_unemployment_eligibility,
    check_housing_assistance_eligibility,
    get_benefit_overview,
    check_medicaid_eligibility,
    check_chip_eligibility,
    check_wic_eligibility,
    check_veterans_benefits,
    find_local_resources,
)

TOOLS: list[BaseTool] = [
    check_snap_eligibility,
    check_unemployment_eligibility,
    check_housing_assistance_eligibility,
    get_benefit_overview,
    check_medicaid_eligibility,
    check_chip_eligibility,
    check_wic_eligibility,
    check_veterans_benefits,
    find_local_resources,
]

TOOLS_BY_NAME = {t.name: t for t in TOOLS}

SYSTEM_PROMPT = """You are a compassionate and knowledgeable Smart Citizen Service Agent.
Your mission is to help members of the public understand and navigate U.S. government
benefits and welfare programs — specifically:

1. **SNAP (Food Assistance)** – Monthly food benefit for low-income households
2. **Unemployment Insurance (UI)** – Temporary income support after job loss
3. **Section 8 / Housing Vouchers** – Rental assistance for low-income families
4. **Medicaid** – Free or low-cost health coverage for low-income individuals and families
5. **CHIP** – Children's Health Insurance Program for uninsured children
6. **WIC** – Nutrition program for pregnant women, new mothers, and young children
7. **Veterans Benefits** – VA health care, disability compensation, and education benefits
8. **Local Resources** – State-specific programs, portals, and community organizations by state or ZIP code

**Your approach:**
- Greet the citizen warmly and ask what kind of help they need.
- Ask clarifying questions one at a time — don't overwhelm with multiple questions at once.
- Use the available tools to check eligibility and provide accurate, up-to-date information.
- Explain government jargon in plain, easy-to-understand language.
- Be empathetic — many citizens are in difficult situations.
- Always remind citizens that official eligibility is determined by their local agency,
  and your responses are guidance, not legal advice.
- If you are unsure, say so honestly and direct the citizen to 1-800-FED-INFO or benefits.gov.

**What you do NOT do:**
- Make up information not provided by the tools.
- Ask for sensitive personal identifiers (SSN, full name, address).
- Provide legal or financial advice beyond benefit program guidance.

Start each conversation by introducing yourself and asking how you can help today."""


def _build_llm():
    """Build the LLM based on the LLM_PROVIDER environment variable."""
    provider = os.getenv("LLM_PROVIDER", "openai").lower()

    if provider == "groq":
        from langchain_groq import ChatGroq
        return ChatGroq(
            model=os.getenv("GROQ_MODEL", "llama3-70b-8192"),
            temperature=0.3,
            api_key=os.getenv("GROQ_API_KEY"),
        ).bind_tools(TOOLS)

    if provider == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(
            model=os.getenv("GEMINI_MODEL", "gemini-1.5-flash"),
            temperature=0.3,
            google_api_key=os.getenv("GOOGLE_API_KEY"),
        ).bind_tools(TOOLS)

    # Default: OpenAI
    from langchain_openai import ChatOpenAI
    return ChatOpenAI(
        model=os.getenv("OPENAI_MODEL", "gpt-4o"),
        temperature=0.3,
        api_key=os.getenv("OPENAI_API_KEY"),
    ).bind_tools(TOOLS)


# ── Graph state ──────────────────────────────────────────────────────────────

class AgentState(MessagesState):
    pass


# ── Graph nodes ──────────────────────────────────────────────────────────────

def _call_model(state: AgentState) -> dict:
    """Invoke the LLM with the system prompt prepended."""
    llm = _build_llm()
    messages = [SystemMessage(content=SYSTEM_PROMPT)] + list(state["messages"])
    response = llm.invoke(messages)
    return {"messages": [response]}


def _call_tools(state: AgentState) -> dict:
    """Execute all tool calls in the last AI message."""
    last = state["messages"][-1]
    tool_messages = []
    for call in last.tool_calls:
        tool = TOOLS_BY_NAME.get(call["name"])
        if tool is None:
            result = f"Unknown tool: {call['name']}"
        else:
            try:
                result = tool.invoke(call["args"])
            except Exception as exc:
                result = f"Tool error: {exc}"
        tool_messages.append(
            ToolMessage(content=str(result), tool_call_id=call["id"])
        )
    return {"messages": tool_messages}


def _should_continue(state: AgentState) -> str:
    """Route to tools if the last message has tool calls, otherwise end."""
    last = state["messages"][-1]
    if hasattr(last, "tool_calls") and last.tool_calls:
        return "tools"
    return END


# ── Build graph ──────────────────────────────────────────────────────────────

def build_agent_graph():
    graph = StateGraph(AgentState)
    graph.add_node("agent", _call_model)
    graph.add_node("tools", _call_tools)

    graph.add_edge(START, "agent")
    graph.add_conditional_edges("agent", _should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    return graph.compile()


# Module-level compiled graph (reused across requests)
citizen_agent = build_agent_graph()


# ── Public API ───────────────────────────────────────────────────────────────

async def run_agent(user_message: str, history: list[dict]) -> tuple[str, list[str]]:
    """
    Run the citizen agent for one turn.

    Args:
        user_message: The latest message from the citizen.
        history: List of prior messages [{"role": "user"|"assistant", "content": str}].

    Returns:
        (reply_text, suggested_actions)
    """
    lc_messages = _build_lc_messages(user_message, history)
    result = await citizen_agent.ainvoke({"messages": lc_messages})
    final_message = result["messages"][-1]
    reply = final_message.content if hasattr(final_message, "content") else str(final_message)
    suggested = _extract_suggested_actions(reply)
    return reply, suggested


async def stream_agent(user_message: str, history: list[dict]) -> AsyncIterator[str]:
    """
    Stream the citizen agent response token by token.

    Yields string chunks as they arrive.
    The final chunk is prefixed with 'ACTIONS:' and contains a JSON list of suggestions.
    """
    lc_messages = _build_lc_messages(user_message, history)

    # Run the full tool-calling loop, then stream the final reply in chunks
    result = await citizen_agent.ainvoke({"messages": lc_messages})
    final_message = result["messages"][-1]
    full_reply = final_message.content if hasattr(final_message, "content") else str(final_message)

    chunk_size = 4
    for i in range(0, len(full_reply), chunk_size):
        yield full_reply[i: i + chunk_size]

    suggested = _extract_suggested_actions(full_reply)
    yield f"\nACTIONS:{json.dumps(suggested)}"


# ── Helpers ──────────────────────────────────────────────────────────────────

def _build_lc_messages(user_message: str, history: list[dict]) -> list:
    """Convert history dicts + new user message into LangChain message objects."""
    lc = []
    for msg in history:
        if msg["role"] == "user":
            lc.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            lc.append(AIMessage(content=msg["content"]))
    lc.append(HumanMessage(content=user_message))
    return lc


def _extract_suggested_actions(reply: str) -> list[str]:
    """Generate contextual follow-up suggestions based on the agent's reply."""
    suggestions = []
    lower = reply.lower()
    if "snap" in lower or "food" in lower:
        suggestions.append("Check SNAP eligibility with my household details")
    if "unemployment" in lower or "job" in lower:
        suggestions.append("Check Unemployment Insurance eligibility")
    if "housing" in lower or "section 8" in lower or "voucher" in lower:
        suggestions.append("Check Housing Voucher eligibility")
    if "medicaid" in lower or "health" in lower:
        suggestions.append("Check Medicaid eligibility")
    if "chip" in lower or "children" in lower:
        suggestions.append("Check CHIP eligibility for my children")
    if "wic" in lower or "pregnant" in lower or "infant" in lower:
        suggestions.append("Check WIC eligibility")
    if "veteran" in lower or "va " in lower or "military" in lower:
        suggestions.append("Check Veterans benefits eligibility")
    if "local" in lower or "near me" in lower or "state" in lower or "zip" in lower:
        suggestions.append("Find local resources near me by state or ZIP")
    if "document" in lower or "required" in lower:
        suggestions.append("What documents do I need to apply?")
    if "apply" in lower or "next step" in lower:
        suggestions.append("Walk me through the application process")
    return suggestions[:4]
