from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    is_guest: bool
    model_config = ConfigDict(from_attributes=True)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class TransactionCreate(BaseModel):
    category: str
    direction: str = "add"
    amount: float = Field(gt=0, le=1000000000)
    description: str = Field(default="", max_length=200)
    note: str | None = None
    payment_method: str | None = None
    transaction_date: date | None = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value):
        allowed = {"income", "expense", "savings", "investment", "emergency"}
        if value not in allowed:
            raise ValueError(f"category must be one of: {', '.join(sorted(allowed))}")
        return value

    @field_validator("direction")
    @classmethod
    def validate_direction(cls, value):
        if value not in {"add", "remove"}:
            raise ValueError("direction must be 'add' or 'remove'")
        return value

    @field_validator("payment_method")
    @classmethod
    def validate_payment_method(cls, value):
        allowed = {"Cash", "UPI", "Net Banking", "Card Payment"}
        if value is not None and value not in allowed:
            raise ValueError(f"payment_method must be one of: {', '.join(sorted(allowed))}")
        return value


class TransactionOut(BaseModel):
    id: int
    category: str
    direction: str
    amount: float
    description: str
    note: str | None = None
    payment_method: str | None = None
    transaction_date: datetime
    model_config = ConfigDict(from_attributes=True)


class MonthlySummary(BaseModel):
    month: str
    income: float
    expense: float
    savings: float
    investment: float
    emergency: float
    allocation_targets: dict[str, float]


class MonthlyAnalytics(BaseModel):
    months: list[dict[str, float | str]]


class UserSettingsUpdate(BaseModel):
    expense_percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)
    savings_percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)
    investment_percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)
    emergency_percentage: Decimal = Field(ge=0, le=100, max_digits=5, decimal_places=2)
    expense_name: str = Field(min_length=1, max_length=40)
    savings_name: str = Field(min_length=1, max_length=40)
    investment_name: str = Field(min_length=1, max_length=40)
    emergency_name: str = Field(min_length=1, max_length=40)

    model_config = ConfigDict(extra="forbid")

    @field_validator("expense_name", "savings_name", "investment_name", "emergency_name")
    @classmethod
    def strip_category_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Category names cannot be empty")
        return value

    @model_validator(mode="after")
    def validate_percentage_total(self):
        total = (
            self.expense_percentage
            + self.savings_percentage
            + self.investment_percentage
            + self.emergency_percentage
        )
        if total != Decimal("100"):
            raise ValueError(f"Allocation percentages must total exactly 100% (received {total}%)")
        return self


class UserSettingsOut(UserSettingsUpdate):
    model_config = ConfigDict(from_attributes=True, extra="forbid")


class MonthlyCategorySettingsUpdate(UserSettingsUpdate):
    @model_validator(mode="after")
    def validate_unique_category_names(self):
        names = [
            " ".join(getattr(self, f"{key}_name").split()).casefold()
            for key in ("expense", "savings", "investment", "emergency")
        ]
        if len(set(names)) != len(names):
            raise ValueError("Category names must be unique within the selected month")
        return self


class MonthlyCategorySettingsOut(BaseModel):
    year: int
    month: int
    expense_percentage: Decimal
    savings_percentage: Decimal
    investment_percentage: Decimal
    emergency_percentage: Decimal
    expense_name: str
    savings_name: str
    investment_name: str
    emergency_name: str
    model_config = ConfigDict(from_attributes=True)


class AIChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: str | None = Field(default=None, max_length=36)
    start_month: str | None = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
    end_month: str | None = Field(default=None, pattern=r"^\d{4}-(0[1-9]|1[0-2])$")


class AIConversationOut(BaseModel):
    id: str
    title: str
    messages: list[dict]
    created_at: datetime
    updated_at: datetime
