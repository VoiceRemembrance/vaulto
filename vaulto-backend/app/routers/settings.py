from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db import get_db
from app.dependencies import get_current_user
from app.models import User, UserSettings
from app.schemas import (
    MonthlyCategorySettingsOut,
    MonthlyCategorySettingsUpdate,
    UserSettingsOut,
    UserSettingsUpdate,
)
from app.settings_service import (
    get_or_create_monthly_category_settings,
    get_or_create_user_settings,
    save_monthly_category_settings,
)

router = APIRouter(prefix="/api/settings", tags=["Settings"])


def parse_month(month: str) -> tuple[int, int]:
    try:
        parsed = datetime.strptime(f"{month}-01", "%Y-%m-%d")
        return parsed.year, parsed.month
    except ValueError:
        raise HTTPException(status_code=422, detail="month must be a valid YYYY-MM value")


@router.get("/monthly", response_model=MonthlyCategorySettingsOut)
def read_monthly_settings(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    year, month_number = parse_month(month)
    return get_or_create_monthly_category_settings(db, user.id, year, month_number)


@router.put("/monthly", response_model=MonthlyCategorySettingsOut)
def update_monthly_settings(
    payload: MonthlyCategorySettingsUpdate,
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    year, month_number = parse_month(month)
    return save_monthly_category_settings(
        db,
        user.id,
        year,
        month_number,
        payload.model_dump(),
    )


@router.get("", response_model=UserSettingsOut)
def read_settings(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return get_or_create_user_settings(db, user.id)


@router.put("", response_model=UserSettingsOut)
def update_settings(
    payload: UserSettingsUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    settings = get_or_create_user_settings(db, user.id)
    for field, value in payload.model_dump().items():
        setattr(settings, field, value)
    try:
        db.commit()
        db.refresh(settings)
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save user settings",
        )
    return settings
