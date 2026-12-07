from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import Boolean, CheckConstraint, DateTime, Float, ForeignKey, JSON, Numeric, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    hashed_password: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_guest: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    transactions: Mapped[list["Transaction"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    settings: Mapped["UserSettings | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", uselist=False
    )


class UserSettings(Base):
    __tablename__ = "user_settings"
    __table_args__ = (
        CheckConstraint("expense_percentage >= 0 AND expense_percentage <= 100", name="ck_user_settings_expense_range"),
        CheckConstraint("savings_percentage >= 0 AND savings_percentage <= 100", name="ck_user_settings_savings_range"),
        CheckConstraint("investment_percentage >= 0 AND investment_percentage <= 100", name="ck_user_settings_investment_range"),
        CheckConstraint("emergency_percentage >= 0 AND emergency_percentage <= 100", name="ck_user_settings_emergency_range"),
        CheckConstraint(
            "expense_percentage + savings_percentage + investment_percentage + emergency_percentage = 100",
            name="ck_user_settings_percentages_total",
        ),
        CheckConstraint(
            "length(trim(expense_name)) > 0 AND length(trim(savings_name)) > 0 "
            "AND length(trim(investment_name)) > 0 AND length(trim(emergency_name)) > 0",
            name="ck_user_settings_category_names_nonempty",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True)
    expense_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=5, server_default=text("5"))
    savings_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=25, server_default=text("25"))
    investment_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=25, server_default=text("25"))
    emergency_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=45, server_default=text("45"))
    expense_name: Mapped[str] = mapped_column(String(40), default="Guilt-free Expense", server_default=text("'Guilt-free Expense'"))
    savings_name: Mapped[str] = mapped_column(String(40), default="Savings", server_default=text("'Savings'"))
    investment_name: Mapped[str] = mapped_column(String(40), default="Investments", server_default=text("'Investments'"))
    emergency_name: Mapped[str] = mapped_column(String(40), default="Emergency Fund", server_default=text("'Emergency Fund'"))

    user: Mapped[User] = relationship(back_populates="settings")


class MonthlyCategorySettings(Base):
    __tablename__ = "monthly_category_settings"
    __table_args__ = (
        UniqueConstraint("user_id", "year", "month", name="uq_monthly_category_settings_user_month"),
        CheckConstraint("year BETWEEN 1 AND 9999", name="ck_monthly_category_settings_year"),
        CheckConstraint("month BETWEEN 1 AND 12", name="ck_monthly_category_settings_month"),
        CheckConstraint("expense_percentage BETWEEN 0 AND 100", name="ck_monthly_category_settings_expense_range"),
        CheckConstraint("savings_percentage BETWEEN 0 AND 100", name="ck_monthly_category_settings_savings_range"),
        CheckConstraint("investment_percentage BETWEEN 0 AND 100", name="ck_monthly_category_settings_investment_range"),
        CheckConstraint("emergency_percentage BETWEEN 0 AND 100", name="ck_monthly_category_settings_emergency_range"),
        CheckConstraint(
            "expense_percentage + savings_percentage + investment_percentage + emergency_percentage = 100",
            name="ck_monthly_category_settings_percentages_total",
        ),
        CheckConstraint(
            "length(trim(expense_name)) > 0 AND length(trim(savings_name)) > 0 "
            "AND length(trim(investment_name)) > 0 AND length(trim(emergency_name)) > 0",
            name="ck_monthly_category_settings_names_nonempty",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    year: Mapped[int] = mapped_column()
    month: Mapped[int] = mapped_column()
    expense_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    savings_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    investment_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    emergency_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2))
    expense_name: Mapped[str] = mapped_column(String(40))
    savings_name: Mapped[str] = mapped_column(String(40))
    investment_name: Mapped[str] = mapped_column(String(40))
    emergency_name: Mapped[str] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    category: Mapped[str] = mapped_column(String(20), index=True)
    direction: Mapped[str] = mapped_column(String(10))
    amount: Mapped[float] = mapped_column(Float)
    description: Mapped[str] = mapped_column(String(200), default="")
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    payment_method: Mapped[str | None] = mapped_column(String(50), nullable=True)
    transaction_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    user: Mapped[User] = relationship(back_populates="transactions")


class AIConversation(Base):
    __tablename__ = "ai_conversations"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(120), default="New conversation")
    messages: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc), index=True)


class AIUsage(Base):
    __tablename__ = "ai_usage"
    __table_args__ = (UniqueConstraint("user_id", "period", name="uq_ai_usage_user_period"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    period: Mapped[str] = mapped_column(String(10), index=True)
    requests: Mapped[int] = mapped_column(default=0)
