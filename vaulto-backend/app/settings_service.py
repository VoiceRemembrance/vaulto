from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.models import MonthlyCategorySettings, UserSettings


def get_or_create_user_settings(db: Session, user_id: int) -> UserSettings:
    try:
        settings = db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load user settings",
        )
    if settings is not None:
        return settings

    settings = UserSettings(user_id=user_id)
    db.add(settings)
    try:
        db.commit()
        db.refresh(settings)
        return settings
    except IntegrityError:
        db.rollback()
        settings = db.scalar(select(UserSettings).where(UserSettings.user_id == user_id))
        if settings is not None:
            return settings
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to create user settings",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load user settings",
        )


def get_or_create_monthly_category_settings(
    db: Session,
    user_id: int,
    year: int,
    month: int,
) -> MonthlyCategorySettings:
    try:
        config = db.scalar(
            select(MonthlyCategorySettings).where(
                MonthlyCategorySettings.user_id == user_id,
                MonthlyCategorySettings.year == year,
                MonthlyCategorySettings.month == month,
            )
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to load monthly category settings",
        )
    if config is not None:
        return config

    legacy = get_or_create_user_settings(db, user_id)
    config = MonthlyCategorySettings(
        user_id=user_id,
        year=year,
        month=month,
        expense_percentage=legacy.expense_percentage,
        savings_percentage=legacy.savings_percentage,
        investment_percentage=legacy.investment_percentage,
        emergency_percentage=legacy.emergency_percentage,
        expense_name=legacy.expense_name,
        savings_name=legacy.savings_name,
        investment_name=legacy.investment_name,
        emergency_name=legacy.emergency_name,
    )
    db.add(config)
    try:
        db.commit()
        db.refresh(config)
        return config
    except IntegrityError:
        db.rollback()
        config = db.scalar(
            select(MonthlyCategorySettings).where(
                MonthlyCategorySettings.user_id == user_id,
                MonthlyCategorySettings.year == year,
                MonthlyCategorySettings.month == month,
            )
        )
        if config is not None:
            return config
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to initialize monthly category settings",
        )
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to initialize monthly category settings",
        )


def save_monthly_category_settings(
    db: Session,
    user_id: int,
    year: int,
    month: int,
    values: dict,
) -> MonthlyCategorySettings:
    config = get_or_create_monthly_category_settings(db, user_id, year, month)
    for field, value in values.items():
        setattr(config, field, value)
    try:
        db.commit()
        db.refresh(config)
        return config
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to save monthly category settings",
        )
