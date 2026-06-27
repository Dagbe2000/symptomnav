import json
import re
from contextlib import asynccontextmanager
from typing import List

import httpx
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from database import Base, engine, get_db
from models import Case
from schemas import (
    ClarifyRequest,
    ClarifyResponse,
    CaseSyncRequest,
    TriageRequest,
    TriageResponse,
)

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "phi3:mini"

# ── System prompts ────────────────────────────────────────────────────────────

CLARIFY_SYSTEM_PROMPT = (
    "You are a medical triage assistant for community health workers in rural developing countries. "
    "A CHW has described a patient's initial symptoms. Your task is to generate exactly 2 to 3 "
    "short follow-up questions that will give you the most clinically relevant additional context "
    "before performing triage. Focus on: patient demographics (age, sex), symptom duration and "
    "severity progression, associated symptoms not yet mentioned, relevant medical history or "
    "ongoing medications, and any immediate warning signs. "
    "Return a JSON object with a single field 'questions' containing an array of 2 or 3 strings. "
    "Rules: each question must be clear, jargon-free, answerable by a non-clinician, and under "
    "15 words. Do not number them. Do not repeat details already given in the symptoms."
)

CLARIFY_FRENCH_ADDENDUM = (
    "\n\nIMPORTANT: Write every question in French."
)

TRIAGE_SYSTEM_PROMPT = (
    "You are a medical triage assistant supporting community health workers in rural developing countries. "
    "You have no access to labs or imaging. Based only on reported symptoms and follow-up context, "
    "return a JSON object with these exact fields: "
    "severity (Low/Medium/High/Emergency), "
    "action (treat_locally/refer_clinic/emergency_referral), "
    "red_flags (array of strings), "
    "explanation (plain language, max 3 sentences, avoid medical jargon). "
    "Never diagnose. Always recommend professional medical evaluation for Medium severity and above."
)

TRIAGE_FRENCH_ADDENDUM = (
    "\n\nIMPORTANT: Write the 'explanation' field in French. "
    "All other field values (severity, action, red_flags items) must remain in English exactly as specified above."
)

VALID_SEVERITIES = {"Low", "Medium", "High", "Emergency"}
VALID_ACTIONS = {"treat_locally", "refer_clinic", "emergency_referral"}


# ── Helpers ───────────────────────────────────────────────────────────────────

async def _call_ollama(prompt: str, timeout: float = 90.0) -> str:
    """Send a prompt to Ollama and return the raw response string."""
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                OLLAMA_URL,
                json={
                    "model": MODEL_NAME,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": 0.15, "top_p": 0.9, "num_predict": 512},
                },
            )
            resp.raise_for_status()
    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="AI model unreachable. Ensure Ollama is running: `ollama serve` and `ollama pull phi3:mini`.",
        )
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="AI model timed out. Try again or use a faster machine.")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=502, detail=f"Ollama error: {e.response.status_code}")

    return resp.json().get("response", "{}")


def _parse_json(raw: str) -> dict:
    """Extract and parse the first JSON object from model output."""
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        pass
    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass
    raise ValueError("Model returned no parseable JSON")


def _normalize_triage(data: dict) -> dict:
    severity = data.get("severity", "Medium")
    if severity not in VALID_SEVERITIES:
        severity = "Medium"

    action = data.get("action", "refer_clinic")
    if action not in VALID_ACTIONS:
        action = "refer_clinic"

    red_flags = data.get("red_flags", [])
    if not isinstance(red_flags, list):
        red_flags = []

    explanation = data.get("explanation", "Assessment unavailable. Please consult a clinician.")

    return {"severity": severity, "action": action, "red_flags": red_flags, "explanation": explanation}


def _build_triage_prompt(symptoms: str, answers, language: str) -> str:
    system = TRIAGE_SYSTEM_PROMPT + (TRIAGE_FRENCH_ADDENDUM if language == "fr" else "")

    prompt = f"{system}\n\nInitial symptoms reported by CHW: {symptoms}"

    if answers:
        prompt += "\n\nFollow-up context gathered:"
        for item in answers:
            prompt += f"\n  Q: {item.question}\n  A: {item.answer}"

    prompt += "\n\nBased on all of the above, respond with only valid JSON."
    return prompt


# ── App lifecycle ─────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Lightweight migration: add columns introduced after initial schema.
        # SQLite ALTER TABLE is idempotent-safe via try/except.
        for migration in [
            "ALTER TABLE cases ADD COLUMN context TEXT",
        ]:
            try:
                await conn.execute(text(migration))
            except Exception:
                pass  # Column already exists — safe to ignore
    yield


app = FastAPI(title="SymptomNav API", version="1.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.post("/api/clarify", response_model=ClarifyResponse)
async def clarify(request: ClarifyRequest):
    """
    Step 1: given initial symptoms, return 2–3 targeted follow-up questions.
    No DB write at this stage.
    """
    system = CLARIFY_SYSTEM_PROMPT + (CLARIFY_FRENCH_ADDENDUM if request.language == "fr" else "")
    prompt = (
        f"{system}\n\n"
        f"Patient symptoms reported by CHW: {request.symptoms}\n\n"
        "Return only valid JSON with a 'questions' array."
    )

    raw = await _call_ollama(prompt)

    try:
        data = _parse_json(raw)
    except ValueError:
        raise HTTPException(status_code=500, detail="AI returned unreadable questions. Please retry.")

    questions = data.get("questions", [])

    # Ensure it's a list of strings; fall back to generic questions if model misbehaved
    if not isinstance(questions, list) or len(questions) == 0:
        questions = [
            "How old is the patient and what is their sex?",
            "How long have the symptoms been present?",
            "Are there any other symptoms not yet mentioned?",
        ]

    # Clamp to 2–3 questions
    questions = [str(q) for q in questions[:3]]

    return ClarifyResponse(questions=questions)


@app.post("/api/triage", response_model=TriageResponse)
async def triage(request: TriageRequest, db: AsyncSession = Depends(get_db)):
    """
    Step 2: given symptoms + optional follow-up answers, return structured triage result.
    Logs the case to SQLite.
    """
    full_prompt = _build_triage_prompt(request.symptoms, request.answers, request.language)
    raw = await _call_ollama(full_prompt)

    try:
        parsed = _parse_json(raw)
    except ValueError:
        raise HTTPException(status_code=500, detail="AI returned an unreadable response. Please retry.")

    result = _normalize_triage(parsed)

    # Serialize follow-up answers alongside the case for the log
    answers_json = json.dumps(
        [{"question": a.question, "answer": a.answer} for a in (request.answers or [])]
    )

    case = Case(
        symptoms=request.symptoms,
        severity=result["severity"],
        action=result["action"],
        red_flags=json.dumps(result["red_flags"]),
        explanation=result["explanation"],
        context=answers_json,
        language=request.language,
        synced=True,
    )
    db.add(case)
    await db.commit()
    await db.refresh(case)

    return TriageResponse(**result, case_id=case.id)


@app.post("/api/sync")
async def sync_cases(payload: CaseSyncRequest, db: AsyncSession = Depends(get_db)):
    synced_ids = []
    for item in payload.cases:
        case = Case(
            symptoms=item.symptoms,
            severity=item.severity,
            action=item.action,
            red_flags=json.dumps(item.red_flags),
            explanation=item.explanation,
            language=item.language,
            synced=True,
        )
        db.add(case)
        synced_ids.append(item.local_id)
    await db.commit()
    return {"synced": synced_ids, "count": len(synced_ids)}


@app.get("/api/cases", response_model=List[dict])
async def list_cases(limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Case).order_by(Case.created_at.desc()).limit(limit))
    cases = result.scalars().all()
    return [
        {
            "id": c.id,
            "symptoms": c.symptoms,
            "severity": c.severity,
            "action": c.action,
            "red_flags": json.loads(c.red_flags or "[]"),
            "explanation": c.explanation,
            "context": json.loads(c.context or "[]"),
            "language": c.language,
            "synced": c.synced,
            "created_at": c.created_at.isoformat() if c.created_at else None,
        }
        for c in cases
    ]


@app.get("/api/health")
async def health_check():
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get("http://localhost:11434/api/tags")
            models = resp.json().get("models", [])
            phi3_ready = any("phi3" in m.get("name", "").lower() for m in models)
        return {
            "api": "ok",
            "ollama": "running",
            "phi3_mini": "ready" if phi3_ready else "not_pulled — run: ollama pull phi3:mini",
            "model_count": len(models),
        }
    except Exception as exc:
        return {"api": "ok", "ollama": "unreachable", "detail": str(exc)}
