from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    app_name: str = "ParhamProject API"
    cors_origins: list[str] = ["http://localhost:5173"]
    database_url: str = "sqlite:///./data/app.db"


settings = Settings()
