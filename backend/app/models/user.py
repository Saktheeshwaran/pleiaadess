
from sqlalchemy import (
    Boolean,
    Column,
    Integer,
    String,
    DateTime,
    Float,
    Text,
    ForeignKey,
    JSON
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum

# =========================
# ENUMS
# =========================

class UserRole(str, enum.Enum):
    INFLUENCER = "influencer"
    ADVERTISER = "advertiser"
    ADMIN = "admin"


class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


# =========================
# USER MODEL
# =========================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    phone = Column(String(20))

    role = Column(String(50), nullable=False)

    # Verification
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    verification_status = Column(String(50), default="pending")

    kyc_document_url = Column(String(255))
    business_license_url = Column(String(255))
    gst_number = Column(String(50))

    # Preferences
    preferred_language = Column(String(10), default="en")
    theme = Column(String(20), default="light")

    # 2FA
    two_fa_enabled = Column(Boolean, default=False)
    two_fa_secret = Column(String(255), nullable=True)
    two_fa_secret_temp = Column(String(255), nullable=True)

    # OAuth
    oauth_provider = Column(String(50), nullable=True)
    oauth_provider_id = Column(String(255), nullable=True)

    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_login = Column(DateTime(timezone=True))

    # Relationships
    influencer_profile = relationship(
        "InfluencerProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete"
    )

    advertiser_profile = relationship(
        "AdvertiserProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete"
    )


# =========================
# INFLUENCER PROFILE
# =========================

class InfluencerProfile(Base):
    __tablename__ = "influencer_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)

    bio = Column(Text)
    specialization = Column(String(100))
    niches = Column(JSON)
    niches = Column(JSON)
    portfolio_url = Column(String(255))
    profile_image = Column(String(255))  # Synced from primary social account

    city = Column(String(100))
    state = Column(String(100))
    country = Column(String(100), default="India")

    # Instagram
    instagram_handle = Column(String(100))
    instagram_followers = Column(Integer, default=0)
    instagram_engagement_rate = Column(Float, default=0.0)
    instagram_verified = Column(Boolean, default=False)

    # YouTube
    youtube_handle = Column(String(100))
    youtube_subscribers = Column(Integer, default=0)
    youtube_engagement_rate = Column(Float, default=0.0)
    youtube_verified = Column(Boolean, default=False)

    # TikTok
    tiktok_handle = Column(String(100))
    tiktok_followers = Column(Integer, default=0)
    tiktok_engagement_rate = Column(Float, default=0.0)
    tiktok_verified = Column(Boolean, default=False)
    
    # Aggregated Stats
    total_reach = Column(Integer, default=0)

    # Audience Demographics
    audience_gender_male = Column(Float, default=50.0)
    audience_gender_female = Column(Float, default=50.0)
    audience_age_18_24 = Column(Float, default=40.0)
    audience_age_25_34 = Column(Float, default=30.0)
    audience_age_35_plus = Column(Float, default=30.0)

    # Pricing
    price_per_post_instagram = Column(Float, default=0.0)
    price_per_video_youtube = Column(Float, default=0.0)
    price_per_video_tiktok = Column(Float, default=0.0)

    # Ratings
    average_rating = Column(Float, default=0.0)
    total_campaigns_completed = Column(Integer, default=0)
    total_earnings = Column(Float, default=0.0)

    # Badges
    has_verification_badge = Column(Boolean, default=False)
    badges = Column(JSON)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="influencer_profile")


# =========================
# ADVERTISER PROFILE
# =========================

class AdvertiserProfile(Base):
    __tablename__ = "advertiser_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)

    company_name = Column(String(150))
    industry = Column(String(100))
    website = Column(String(255))
    company_size = Column(String(50))

    average_rating = Column(Float, default=0.0)
    total_campaigns = Column(Integer, default=0)
    total_spent = Column(Float, default=0.0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="advertiser_profile")

# from sqlalchemy import Boolean, Column, Integer, String, DateTime, Float, Enum, Text, ForeignKey, JSON
# from sqlalchemy.orm import relationship
# from sqlalchemy.sql import func
# from app.core.database import Base
# import enum


# class UserRole(str, enum.Enum):
#     INFLUENCER = "influencer"
#     ADVERTISER = "advertiser"
#     ADMIN = "admin"


# class VerificationStatus(str, enum.Enum):
#     PENDING = "pending"
#     VERIFIED = "verified"
#     REJECTED = "rejected"


# class User(Base):
#     __tablename__ = "users"
    
#     id = Column(Integer, primary_key=True, index=True)
#     email = Column(String, unique=True, index=True, nullable=False)
#     hashed_password = Column(String, nullable=False)
#     full_name = Column(String, nullable=False)
#     phone = Column(String(50))
#     # role = Column(Enum(UserRole), nullable=False)
#     role = Column(String, nullable=False)
    
#     # Verification
#     is_active = Column(Boolean, default=True)
#     is_verified = Column(Boolean, default=False)
#     # verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.PENDING)
#     verification_status = Column(String, default="pending")
#     kyc_document_url = Column(String(100))
#     business_license_url = Column(String(100))
#     gst_number = Column(String(50))
    
#     # Preferences
#     preferred_language = Column(String, default="en")
#     theme = Column(String, default="light")  # light or dark
    
#     # 2FA
#     two_fa_enabled = Column(Boolean, default=False)
#     two_fa_secret = Column(String, nullable=True)
#     two_fa_secret_temp = Column(String, nullable=True)  # Temporary storage during setup
    
#     # OAuth / Social Login
#     oauth_provider = Column(String, nullable=True)  # google, facebook, twitter, linkedin
#     oauth_provider_id = Column(String, nullable=True)  # Provider's user ID
    
#     # Timestamps
#     created_at = Column(DateTime(timezone=True), server_default=func.now())
#     updated_at = Column(DateTime(timezone=True), onupdate=func.now())
#     last_login = Column(DateTime(timezone=True))

    
#     # Relationships
#     influencer_profile = relationship("InfluencerProfile", back_populates="user", uselist=False)
#     advertiser_profile = relationship("AdvertiserProfile", back_populates="user", uselist=False)


# class InfluencerProfile(Base):
#     __tablename__ = "influencer_profiles"
    
#     id = Column(Integer, primary_key=True, index=True)
#     user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    
#     # Profile Details
#     bio = Column(Text)
#     specialization = Column(String(50))  # Fashion, Tech, Lifestyle, etc.
#     niches = Column(JSON)  # Array of niches
#     portfolio_url = Column(String(100))
    
#     # Location
#     city = Column(String(50))
#     state = Column(String(50))
#     country = Column(String(50), default="India")
    
#     # Social Media Stats
#     instagram_handle = Column(String(50))
#     instagram_followers = Column(Integer, default=0)
#     instagram_engagement_rate = Column(Float, default=0.0)
#     instagram_verified = Column(Boolean, default=False)
    
#     youtube_handle = Column(String(50))
#     youtube_subscribers = Column(Integer, default=0)
#     youtube_engagement_rate = Column(Float, default=0.0)
#     youtube_verified = Column(Boolean, default=False)
    
#     tiktok_handle = Column(String(50))
#     tiktok_followers = Column(Integer, default=0)
#     tiktok_engagement_rate = Column(Float, default=0.0)
#     tiktok_verified = Column(Boolean, default=False)
    
#     # Audience Demographics
#     # (Percentages as values between 0.0 and 100.0)
#     audience_gender_male = Column(Float, default=50.0)
#     audience_gender_female = Column(Float, default=50.0)
#     audience_age_18_24 = Column(Float, default=40.0)
#     audience_age_25_34 = Column(Float, default=30.0)
#     audience_age_35_plus = Column(Float, default=30.0)
    
#     # Pricing
#     price_per_post_instagram = Column(Float, default=0.0)
#     price_per_video_youtube = Column(Float, default=0.0)
#     price_per_video_tiktok = Column(Float, default=0.0)
    
#     # Ratings
#     average_rating = Column(Float, default=0.0)
#     total_campaigns_completed = Column(Integer, default=0)
#     total_earnings = Column(Float, default=0.0)
    
#     # Badges
#     has_verification_badge = Column(Boolean, default=False)
#     badges = Column(JSON)  # Array of achievement badges
    
#     # Timestamps
#     created_at = Column(DateTime(timezone=True), server_default=func.now())
#     updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
#     # Relationships
#     user = relationship("User", back_populates="influencer_profile")


# class AdvertiserProfile(Base):
#     __tablename__ = "advertiser_profiles"
    
#     id = Column(Integer, primary_key=True, index=True)
#     user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    
#     # Business Details
#     company_name = Column(String(150))
#     industry = Column(String(50))
#     website = Column(String(100))
#     company_size = Column(String(50))
    
#     # Ratings
#     average_rating = Column(Float, default=0.0)
#     total_campaigns = Column(Integer, default=0)
#     total_spent = Column(Float, default=0.0)
    
#     # Timestamps
#     created_at = Column(DateTime(timezone=True), server_default=func.now())
#     updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
#     # Relationships
#     user = relationship("User", back_populates="advertiser_profile")
