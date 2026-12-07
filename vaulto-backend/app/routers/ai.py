import calendar
import uuid
from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from google.genai import errors as gemini_errors
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from app.ai_service import answer
from app.core.config import settings
from app.db import get_db
from app.dependencies import get_current_user
from app.models import AIConversation, AIUsage, Transaction, User
from app.schemas import AIChatIn

router = APIRouter(prefix="/api/ai", tags=["Vaulto AI"])
CAT_NAMES = {"income": "Income", "expense": "Expense", "savings": "Savings", "investment": "Investment", "emergency": "Emergency fund"}


def _gemini_http_error(exc: gemini_errors.APIError) -> HTTPException:
    code = getattr(exc, "code", None)
    if code == 429:
        return HTTPException(429, "Gemini quota is temporarily exhausted. Please retry later.")
    if code == 503:
        return HTTPException(503, "Gemini is temporarily unavailable. Please try again shortly.")
    if code == 400 and "User location is not supported for the API use." in str(getattr(exc, "message", "") or ""):
        return HTTPException(502, "Gemini rejected this backend request because its location is not eligible for the API. Contact support for help with the backend's network location.")
    if code in (401, 403):
        return HTTPException(502, "Gemini rejected the backend credentials or project permissions. Check the Gemini API configuration.")
    if code == 404:
        return HTTPException(502, "The configured Gemini model is unavailable. Check the model configuration.")
    return HTTPException(502, "Vaulto AI could not reach Gemini. Please try again shortly.")


def _month_bounds(start: str, end: str):
    if start > end:
        raise HTTPException(422, "Start month must be on or before end month")
    sy, sm = map(int, start.split("-")); ey, em = map(int, end.split("-"))
    first = datetime(sy, sm, 1, tzinfo=timezone.utc)
    after = datetime(ey + (em == 12), 1 if em == 12 else em + 1, 1, tzinfo=timezone.utc)
    return first, after


def financial_context(db: Session, user: User, start: str, end: str) -> dict:
    first, after = _month_bounds(start, end)
    rows = list(db.scalars(select(Transaction).where(Transaction.user_id == user.id, Transaction.transaction_date >= first, Transaction.transaction_date < after).order_by(Transaction.transaction_date.desc(), Transaction.id.desc())))
    sums = {category: 0.0 for category in CAT_NAMES}
    counts = {category: 0 for category in CAT_NAMES}
    monthly = {}
    payment = {}
    for row in rows:
        amount = float(row.amount) * (-1 if row.direction == "remove" else 1)
        sums[row.category] = sums.get(row.category, 0.0) + amount
        counts[row.category] = counts.get(row.category, 0) + 1
        month = row.transaction_date.strftime("%Y-%m")
        monthly.setdefault(month, {key: 0.0 for key in CAT_NAMES})[row.category] += amount
        if row.payment_method:
            payment[row.payment_method] = payment.get(row.payment_method, 0.0) + amount
    config = user.settings
    percentages = {}
    targets = {}
    if config:
        for key in ("expense", "savings", "investment", "emergency"):
            percentages[config.__getattribute__(f"{key}_name")] = float(config.__getattribute__(f"{key}_percentage"))
            targets[config.__getattribute__(f"{key}_name")] = round(max(0, sums["income"]) * float(config.__getattribute__(f"{key}_percentage")) / 100, 2)
    return {
        "period": {"start_month": start, "end_month": end},
        "totals_inr": {CAT_NAMES[k]: round(v, 2) for k, v in sums.items()},
        "transaction_counts": {CAT_NAMES[k]: v for k, v in counts.items()},
        "allocation_percentages": percentages,
        "allocation_targets_inr": targets,
        "monthly_totals_inr": monthly,
        "payment_method_totals_inr": {k: round(v, 2) for k, v in payment.items()},
        "largest_transactions": [{"date": row.transaction_date.date().isoformat(), "category": CAT_NAMES.get(row.category, row.category), "amount_inr": round(float(row.amount), 2), "direction": row.direction, "description": (row.description or "")[:80]} for row in sorted(rows, key=lambda item: float(item.amount), reverse=True)[:10]],
        "records_included": len(rows),
        "note": "Totals use all records in range. Largest transactions list is capped at ten. Allocation targets are approximate based on recorded income in selected range.",
    }


def _get_conversation(db, user_id, conversation_id):
    if not conversation_id:
        return AIConversation(id=str(uuid.uuid4()), user_id=user_id, title="New conversation", messages=[])
    conversation = db.scalar(select(AIConversation).where(AIConversation.id == conversation_id, AIConversation.user_id == user_id))
    if not conversation:
        raise HTTPException(404, "Conversation not found")
    return conversation


@router.get("/conversations")
def list_conversations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    items = db.scalars(select(AIConversation).where(AIConversation.user_id == user.id).order_by(AIConversation.updated_at.desc()).limit(50))
    return [{"id": c.id, "title": c.title, "updated_at": c.updated_at} for c in items]


@router.get("/conversations/{conversation_id}")
def read_conversation(conversation_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conversation = _get_conversation(db, user.id, conversation_id)
    return {"id": conversation.id, "title": conversation.title, "messages": conversation.messages, "created_at": conversation.created_at, "updated_at": conversation.updated_at}


@router.delete("/conversations/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conversation = _get_conversation(db, user.id, conversation_id)
    db.delete(conversation); db.commit()


@router.get("/usage")
def usage(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    today = date.today().isoformat(); month = today[:7]
    daily = db.scalar(select(AIUsage.requests).where(AIUsage.user_id == user.id, AIUsage.period == today)) or 0
    monthly = db.scalar(select(func.sum(AIUsage.requests)).where(AIUsage.user_id == user.id, AIUsage.period.like(f"{month}%"))) or 0
    return {"daily_requests": daily, "daily_limit": settings.ai_daily_request_limit, "monthly_requests": monthly, "monthly_limit": settings.ai_monthly_request_limit}


@router.post("/chat")
def chat(payload: AIChatIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not settings.gemini_api_key:
        raise HTTPException(503, "Vaulto AI is not configured. Add GEMINI_API_KEY to the backend environment.")
    if not settings.gemini_allow_financial_data:
        raise HTTPException(503, "Vaulto AI financial sharing is disabled. Review Gemini data-use terms, then enable GEMINI_ALLOW_FINANCIAL_DATA if you accept them.")
    now = date.today(); today = now.isoformat(); month_prefix = now.strftime("%Y-%m")
    daily_count = db.scalar(select(AIUsage.requests).where(AIUsage.user_id == user.id, AIUsage.period == today)) or 0
    monthly_count = db.scalar(select(func.sum(AIUsage.requests)).where(AIUsage.user_id == user.id, AIUsage.period.like(f"{month_prefix}%"))) or 0
    if daily_count >= settings.ai_daily_request_limit or monthly_count >= settings.ai_monthly_request_limit:
        raise HTTPException(429, "Vaulto AI request limit reached. Please try again after the limit resets.")
    current = datetime.now(timezone.utc)
    start = payload.start_month or current.strftime("%Y-%m")
    end = payload.end_month or start
    _month_bounds(start, end)
    conversation = _get_conversation(db, user.id, payload.conversation_id)
    context = financial_context(db, user, start, end)
    history = conversation.messages[-12:]
    try:
        reply = answer(payload.message.strip(), history, context)
    except gemini_errors.APIError as exc:
        raise _gemini_http_error(exc) from exc
    except Exception as exc:
        if isinstance(exc, TimeoutError) or "timeout" in type(exc).__name__.lower():
            raise HTTPException(504, "Gemini took too long to respond. Please try again shortly.") from exc
        raise HTTPException(502, "Vaulto AI could not complete that request. Please try again.")
    usage_row = db.scalar(select(AIUsage).where(AIUsage.user_id == user.id, AIUsage.period == today))
    if not usage_row:
        usage_row = AIUsage(user_id=user.id, period=today, requests=0); db.add(usage_row)
    usage_row.requests += 1
    if conversation.id is None:
        conversation.id = str(uuid.uuid4())
    conversation.messages = (conversation.messages or []) + [
        {"role": "user", "content": payload.message.strip(), "created_at": current.isoformat()},
        {"role": "assistant", "content": reply, "created_at": datetime.now(timezone.utc).isoformat(), "type": "text"},
    ]
    conversation.messages = conversation.messages[-40:]
    if conversation.title == "New conversation": conversation.title = payload.message.strip()[:100]
    db.add(conversation); db.commit()
    return {"conversation_id": conversation.id, "reply": reply, "type": "text", "period": {"start_month": start, "end_month": end}, "usage": {"daily_requests": daily_count + 1, "daily_limit": settings.ai_daily_request_limit, "monthly_requests": monthly_count + 1, "monthly_limit": settings.ai_monthly_request_limit}}
