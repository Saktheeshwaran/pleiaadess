from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List, Optional


class Settings(BaseSettings):
    # Project Info
    PROJECT_NAME: str = "Pleiadess"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30  # 30 days
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]
    
    # Database Configuration
    # Environment selector: 'local' or 'production'
    ENVIRONMENT: str = "local"
    
    # Local Database (MySQL)
    MYSQL_HOST: str = "localhost"
    MYSQL_USER: str = "root"
    MYSQL_PASSWORD: str = ""
    MYSQL_DATABASE: str = "pleiadess"
    MYSQL_PORT: int = 3306
    DATABASE_URL_LOCAL: Optional[str] = None
    
    # Production Database (AWS RDS PostgreSQL)
    DB_HOST: str = ""
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""
    DB_NAME: str = "pleiadess"
    DB_PORT: int = 5432
    DATABASE_URL_PRODUCTION: Optional[str] = None
    
    # Active DATABASE_URL - auto-selected based on ENVIRONMENT
    @property
    def DATABASE_URL(self) -> str:
        """
        Dynamically select database URL based on ENVIRONMENT.
        - 'local': Uses MySQL (auto-constructed from MYSQL_* vars)
        - 'production': Uses PostgreSQL (auto-constructed from DB_* vars)
        """
        if self.ENVIRONMENT.lower() in ["production", "aws", "prod"]:
            return self._get_production_database_url()
        return self._get_local_database_url()
    
    def _get_local_database_url(self) -> str:
        """Construct local MySQL database URL from components"""
        if self.DATABASE_URL_LOCAL:
            return self.DATABASE_URL_LOCAL
        # Construct MySQL URL from individual components
        return f"mysql+pymysql://{self.MYSQL_USER}:{self.MYSQL_PASSWORD}@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"
    
    def _get_production_database_url(self) -> str:
        """Construct production PostgreSQL database URL from components"""
        if self.DATABASE_URL_PRODUCTION:
            return self.DATABASE_URL_PRODUCTION
        # Construct PostgreSQL URL from individual components
        return f"postgresql+psycopg://{self.DB_USER}:{self.DB_PASSWORD}@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"
    
    # Payment Gateways
    STRIPE_API_KEY: Optional[str] = None
    STRIPE_WEBHOOK_SECRET: Optional[str] = None
    RAZORPAY_KEY_ID: Optional[str] = None
    RAZORPAY_KEY_SECRET: Optional[str] = None
    PAYPAL_CLIENT_ID: Optional[str] = None
    PAYPAL_CLIENT_SECRET: Optional[str] = None
    
    # Platform Commission
    PLATFORM_COMMISSION_PERCENTAGE: float = 15.0  # 15% platform fee
    
    # File Upload
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB
    UPLOAD_DIR: str = "uploads"
    
    # Email (for notifications)
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: Optional[int] = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    EMAILS_FROM_EMAIL: Optional[str] = None
    EMAILS_FROM_NAME: Optional[str] = None
    
    # Social Media API Keys (for verification)
    INSTAGRAM_CLIENT_ID: Optional[str] = None
    INSTAGRAM_CLIENT_SECRET: Optional[str] = None
    YOUTUBE_API_KEY: Optional[str] = None
    TIKTOK_CLIENT_KEY: Optional[str] = None
    
    # OAuth API Keys
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    FACEBOOK_CLIENT_ID: Optional[str] = None
    FACEBOOK_CLIENT_SECRET: Optional[str] = None
    TWITTER_CLIENT_ID: Optional[str] = None
    TWITTER_CLIENT_SECRET: Optional[str] = None
    LINKEDIN_CLIENT_ID: Optional[str] = None
    LINKEDIN_CLIENT_SECRET: Optional[str] = None
    
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")


settings = Settings()
