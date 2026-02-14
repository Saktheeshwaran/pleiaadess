from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Create database engine
connect_args = {}
engine_kwargs = {}

if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
else:
    engine_kwargs = {
        "pool_pre_ping": True,
        "pool_size": 10,
        "max_overflow": 20
    }

# DEBUG: Check connection string
print(f"DEBUG: Connecting to DB with URL starting with: {settings.DATABASE_URL.split('@')[-1]}")
print(f"DEBUG: Full URL (masked): {settings.DATABASE_URL.replace(settings.MYSQL_PASSWORD, '***') if settings.MYSQL_PASSWORD else settings.DATABASE_URL}")

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    **engine_kwargs
)

# Create SessionLocal class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for models
Base = declarative_base()


# Dependency to get database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
