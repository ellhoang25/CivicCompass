from pydantic import BaseModel, Field
from typing import Optional, List
from enum import Enum


class BenefitCategory(str, Enum):
    UNEMPLOYMENT = "unemployment"
    HOUSING = "housing"
    FOOD = "food"
    GENERAL = "general"


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    session_id: Optional[str] = Field(None, description="Session ID to maintain conversation context")
    history: Optional[List[ChatMessage]] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    sources: Optional[List[str]] = Field(default_factory=list)
    suggested_actions: Optional[List[str]] = Field(default_factory=list)


class EligibilityRequest(BaseModel):
    benefit_category: BenefitCategory
    household_size: int = Field(..., ge=1, le=20)
    monthly_income: float = Field(..., ge=0)
    state: str = Field(..., min_length=2, max_length=2)


class EligibilityResult(BaseModel):
    eligible: bool
    benefit_category: BenefitCategory
    estimated_amount: Optional[str] = None
    next_steps: List[str] = Field(default_factory=list)
    required_documents: List[str] = Field(default_factory=list)
