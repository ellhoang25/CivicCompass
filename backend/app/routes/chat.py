import uuid
from fastapi import APIRouter, HTTPException
from app.models.schemas import ChatRequest, ChatResponse
from app.agents.citizen_agent import run_agent

router = APIRouter()


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Send a message to the Smart Citizen Service Agent and receive a reply.
    Optionally include conversation history to maintain context across turns.
    """
    session_id = request.session_id or str(uuid.uuid4())

    history = [msg.model_dump() for msg in (request.history or [])]

    try:
        reply, suggested_actions = await run_agent(request.message, history)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(exc)}") from exc

    return ChatResponse(
        reply=reply,
        session_id=session_id,
        suggested_actions=suggested_actions,
    )
