from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class AnswerItem(BaseModel):
    question: str
    answer: str


class ClarifyRequest(BaseModel):
    symptoms: str = Field(..., min_length=3, max_length=2000)
    language: str = Field(default="en", pattern="^(en|fr)$")


class ClarifyResponse(BaseModel):
    questions: List[str]


class TriageRequest(BaseModel):
    symptoms: str = Field(..., min_length=3, max_length=2000)
    language: str = Field(default="en", pattern="^(en|fr)$")
    answers: Optional[List[AnswerItem]] = None   # follow-up Q&A from clarification step


class TriageResponse(BaseModel):
    severity: str
    action: str
    red_flags: List[str]
    explanation: str
    case_id: Optional[int] = None


class CaseSyncItem(BaseModel):
    local_id: str
    symptoms: str
    severity: str
    action: str
    red_flags: List[str]
    explanation: str
    language: str
    created_at: str


class CaseSyncRequest(BaseModel):
    cases: List[CaseSyncItem]


class CaseOut(BaseModel):
    id: int
    symptoms: str
    severity: str
    action: str
    red_flags: List[str]
    explanation: str
    language: str
    synced: bool
    created_at: Optional[datetime]

    class Config:
        from_attributes = True
