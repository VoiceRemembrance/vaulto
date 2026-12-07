from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Vaulto API"
    secret_key: str = "replace-this-with-a-long-random-secret"
    access_token_expire_minutes: int = 60 * 24 * 7
    database_url: str = "sqlite:///./vaulto.db"
    frontend_origin: str = "http://localhost:5173"
    gemini_api_key: str = ""
    gemini_primary_model: str = "gemini-3.8-flash"
    gemini_lite_model: str = "gemini-3.5-flash-lite"
    gemini_allow_financial_data: bool = False
    ai_daily_request_limit: int = 20
    ai_monthly_request_limit: int = 200
    ai_max_output_tokens: int = 700
    ai_timeout_seconds: int = 25

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
