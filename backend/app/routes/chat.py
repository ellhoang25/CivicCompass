import uuid
import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.models.schemas import ChatRequest, ChatResponse
from app.agents.citizen_agent import run_agent, stream_agent

router = APIRouter()


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Send a message to the Smart Citizen Service Agent and receive a full reply.
    Optionally include conversation history to maintain context across turns.
    """
    session_id = request.session_id or str(uuid.uuid4())
    history = [msg.model_dump() for msg in (request.history or [])]

    try:
        reply, suggested_actions = await run_agent(request.message, history)
    except Exception as exc:
        _raise_friendly(exc)

    return ChatResponse(
        reply=reply,
        session_id=session_id,
        suggested_actions=suggested_actions,
    )


@router.post("/stream")
async def chat_stream(request: ChatRequest):
    """
    Stream the agent response as Server-Sent Events (SSE).

    Each event is one of:
      data: <text chunk>          — incremental reply text
      data: [DONE]                — stream finished
      data: {"actions": [...]}    — suggested follow-up actions (final event)
    """
    session_id = request.session_id or str(uuid.uuid4())
    history = [msg.model_dump() for msg in (request.history or [])]

    async def event_generator():
        # Emit session_id as first event so the client can capture it
        yield f"data: {json.dumps({'session_id': session_id})}\n\n"
        try:
            async for chunk in stream_agent(request.message, history):
                if chunk.startswith("\nACTIONS:"):
                    actions = json.loads(chunk[len("\nACTIONS:"):])
                    yield f"data: {json.dumps({'actions': actions})}\n\n"
                else:
                    yield f"data: {json.dumps({'token': chunk})}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'error': _friendly_error(exc)})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


def _friendly_error(exc: Exception) -> str:
    """Convert known API errors into user-friendly messages."""
    msg = str(exc)
    if "credit_balance_exhausted" in msg or "insufficient_quota" in msg:
        return (
            "The AI service is temporarily unavailable due to billing limits. "
            "Please contact the administrator or try again later."
        )
    if "rate_limit" in msg.lower() or "429" in msg:
        return "Too many requests — please wait a moment and try again."
    if "authentication" in msg.lower() or "api_key" in msg.lower() or "401" in msg:
        return "Authentication error — the API key may be invalid or missing."
    return f"Agent error: {msg}"


def _raise_friendly(exc: Exception):
    raise HTTPException(status_code=500, detail=_friendly_error(exc)) from exc
