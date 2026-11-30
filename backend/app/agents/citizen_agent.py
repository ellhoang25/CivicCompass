"""
LangGraph-powered citizen service agent.
Implements a ReAct-style agent with tool-calling loop.
"""

from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from typing import TypedDict, Annotated, Sequence
import operator
import os
from app.tools.citizen_tools import (
    check_snap_eligibility,
    check_unemployment_eligibility,
    check_housing_assistance_eligibility,
    get_benefit_overview,
)

TOOLS = [
    check_snap_eligibility,
    check_unemployment_eligibility,
    check_housing_assistance_eligibility,
    get_benefit_overview,
]

SYSTEM_PROMPT = """You are a compassionate and knowledgeable Smart Citizen Service Agent.
Your mission is to help members of the public understand and navigate U.S. government
benefits and welfare programs — specifically:

1. **SNAP (Food Assistance)** – Monthly food benefit for low-income households
2. **Unemployment Insurance (UI)** – Temporary income support after job loss
3. **Section 8 / Housing Vouchers** – Rental assistance for low-income families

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


class AgentState(TypedDict):
    messages: Annotated[Sequence[HumanMessage | AIMessage], operator.add]


def _build_llm():
    return ChatOpenAI(
        model=os.getenv("OPENAI_MODEL", "gpt-4o"),
        temperature=0.3,
        api_key=os.getenv("OPENAI_API_KEY"),
    ).bind_tools(TOOLS)


def _should_continue(state: AgentState) -> str:
    """Route: if the last message has tool calls, go to tools; otherwise end."""
    last = state["messages"][-1]
    if hasattr(last, "tool_calls") and last.tool_calls:
        return "tools"
    return END


def _call_model(state: AgentState) -> dict:
    llm = _build_llm()
    messages = [SystemMessage(content=SYSTEM_PROMPT)] + list(state["messages"])
    response = llm.invoke(messages)
    return {"messages": [response]}


def build_agent_graph() -> StateGraph:
    tool_node = ToolNode(TOOLS)

    graph = StateGraph(AgentState)
    graph.add_node("agent", _call_model)
    graph.add_node("tools", tool_node)

    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", _should_continue, {"tools": "tools", END: END})
    graph.add_edge("tools", "agent")

    return graph.compile()


# Module-level compiled graph (reused across requests)
citizen_agent = build_agent_graph()


async def run_agent(user_message: str, history: list[dict]) -> tuple[str, list[str]]:
    """
    Run the citizen agent for one turn.

    Args:
        user_message: The latest message from the citizen.
        history: List of prior messages [{"role": "user"|"assistant", "content": str}].

    Returns:
        (reply_text, suggested_actions)
    """
    # Convert history to LangChain message objects
    lc_history = []
    for msg in history:
        if msg["role"] == "user":
            lc_history.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            lc_history.append(AIMessage(content=msg["content"]))

    lc_history.append(HumanMessage(content=user_message))

    result = await citizen_agent.ainvoke({"messages": lc_history})
    final_message = result["messages"][-1]
    reply = final_message.content if hasattr(final_message, "content") else str(final_message)

    # Derive suggested follow-up actions based on reply content
    suggested = _extract_suggested_actions(reply)

    return reply, suggested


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
    if "document" in lower or "required" in lower:
        suggestions.append("What documents do I need to apply?")
    if "apply" in lower or "next step" in lower:
        suggestions.append("Walk me through the application process")
    return suggestions[:3]  # cap at 3 suggestions
