from sqlalchemy import Column, Integer, String, DateTime, Enum, ForeignKey, Text, Boolean, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class DocumentType(str, enum.Enum):
    AADHAAR = "aadhaar"
    PAN = "pan"
    GST = "gst"
    BUSINESS_LICENSE = "business_license"
    PASSPORT = "passport"
    DRIVING_LICENSE = "driving_license"


class KYCStatus(str, enum.Enum):
    PENDING = "pending"
    UNDER_REVIEW = "under_review"
    VERIFIED = "verified"
    REJECTED = "rejected"


class SocialPlatform(str, enum.Enum):
    instagram = "instagram"
    youtube = "youtube"
    tiktok = "tiktok"
    twitter = "twitter"
    facebook = "facebook"
    linkedin = "linkedin"


class KYCDocument(Base):
    """Model for storing KYC documents"""
    __tablename__ = "kyc_documents"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Document Details
    document_type = Column(Enum(DocumentType), nullable=False)
    document_number = Column(String(100))  # Document ID/Number
    file_url = Column(String(100), nullable=False)
    file_name = Column(String(100))
    file_size = Column(Integer)  # Size in bytes
    
    # Verification
    status = Column(Enum(KYCStatus), default=KYCStatus.PENDING)
    rejection_reason = Column(Text)
    verified_at = Column(DateTime(timezone=True))
    verified_by = Column(Integer, ForeignKey("users.id"))  # Admin who verified
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="kyc_documents")
    verifier = relationship("User", foreign_keys=[verified_by])


class SocialAccount(Base):
    """Model for storing linked social media accounts"""
    __tablename__ = "social_accounts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Platform Details
    platform = Column(Enum(SocialPlatform), nullable=False)
    handle = Column(String(100), nullable=False)  # @username
    profile_url = Column(String(100))
    profile_picture = Column(String(255), nullable=True)  # URL of profile image
    
    # Metrics
    followers = Column(Integer, default=0)
    engagement_rate = Column(Float, default=0.0)
    
    # Verification
    is_verified = Column(Boolean, default=False)  # Platform's blue check
    is_linked = Column(Boolean, default=False)  # Successfully linked to our platform
    verification_token = Column(String(100))  # For OAuth or manual verification
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    last_synced_at = Column(DateTime(timezone=True))  # Last time metrics were updated
    
    # Relationships
    user = relationship("User", backref="social_accounts")
