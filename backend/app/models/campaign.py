"""
Campaign models for managing advertising campaigns
"""
from sqlalchemy import Column, Integer, String, DateTime, Date, ForeignKey, Text, Float, Boolean, Enum as SQLEnum, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class CampaignStatus(str, enum.Enum):
    """Campaign lifecycle states"""
    DRAFT = "draft"  # Advertiser is still creating
    ACTIVE = "active"  # Published, accepting influencers
    IN_PROGRESS = "in_progress"  # Campaign is running
    COMPLETED = "completed"  # Campaign finished
    CANCELLED = "cancelled"  # Campaign cancelled
    PAUSED = "paused"  # Temporarily paused


class InfluencerCampaignStatus(str, enum.Enum):
    """Status of influencer participation in campaign"""
    INVITED = "invited"  # Influencer was invited
    APPLIED = "applied"  # Influencer applied
    ACCEPTED = "accepted"  # Advertiser accepted influencer
    REJECTED = "rejected"  # Advertiser rejected influencer
    ACTIVE = "active"  # Influencer is working on campaign
    SUBMITTED = "submitted"  # Influencer submitted content
    COMPLETED = "completed"  # Campaign completed for this influencer
    CANCELLED = "cancelled"  # Participation cancelled


class PostingProofStatus(str, enum.Enum):
    """Status of content posting proof verification"""
    PENDING = "pending"  # Awaiting review
    APPROVED = "approved"  # Proof approved
    REJECTED = "rejected"  # Proof rejected
    NEEDS_REVISION = "needs_revision"  # Needs changes


class Campaign(Base):
    """Main campaign model"""
    __tablename__ = "campaigns"
    
    id = Column(Integer, primary_key=True, index=True)
    advertiser_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Campaign Details
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(100))  # Tech, Fashion, Food, etc.
    
    # Requirements
    # Requirements
    required_deliverables = Column(JSON)
    
    # Targeting
    target_audience = Column(JSON)
    target_platforms = Column(JSON)
    
    # Budget & Pricing
    budget = Column(Float, nullable=False)
    platform_fee = Column(Float, default=0.0)
    
    # Media
    campaign_poster_url = Column(String(500))
    campaign_video_url = Column(String(500))
    brand_assets = Column(JSON)
    
    # Timeline
    # Timeline
    start_date = Column(Date)
    end_date = Column(Date)
    # application_deadline = Column(DateTime(timezone=True)) -> Not in schema
    
    # Status
    status = Column(String(50), default="draft")
    
    # Settings
    # Settings
    # is_public = Column(Boolean, default=True) -> Not in schema
    # auto_accept = Column(Boolean, default=False) -> Not in schema
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    # published_at = Column(DateTime(timezone=True)) -> Not in schema
    
    # Stats (from schema)
    total_applications = Column(Integer, default=0)
    selected_influencers = Column(Integer, default=0)
    
    # Relationships
    advertiser = relationship("User", backref="campaigns")
    influencer_campaigns = relationship("InfluencerCampaign", back_populates="campaign")
    content = relationship("CampaignContent", back_populates="campaign")
    analytics = relationship("CampaignAnalytics", back_populates="campaign", uselist=False)


class InfluencerCampaign(Base):
    """Many-to-many relationship between influencers and campaigns"""
    __tablename__ = "influencer_campaigns"
    
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    influencer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Status & Tracking
    status = Column(String(50), default="applied")
    
    # Application
    application_message = Column(Text)  # Why they want to join
    proposed_content = Column(Text)  # Their content proposal
    
    # Pricing (can be negotiated)
    agreed_price = Column(Float)
    
    # Acceptance/Rejection
    accepted_at = Column(DateTime(timezone=True))
    rejected_at = Column(DateTime(timezone=True))
    rejection_reason = Column(Text)
    
    # Content Upload Timeline (set by influencer when accepting)
    content_upload_start = Column(DateTime(timezone=True))  # When influencer will start
    content_upload_end = Column(DateTime(timezone=True))    # When influencer will finish
    
    # Payment/Escrow Status
    payment_status = Column(String(50), default="pending")  # pending, paid, released, refunded
    payment_amount = Column(Float)  # Amount held in escrow
    payment_at = Column(DateTime(timezone=True))  # When payment was made
    payment_released_at = Column(DateTime(timezone=True))  # When payment was released
    
    # Completion
    submitted_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    campaign = relationship("Campaign", back_populates="influencer_campaigns")
    influencer = relationship("User", backref="influencer_campaigns")
    posting_proofs = relationship("PostingProof", back_populates="influencer_campaign")


class CampaignContent(Base):
    """Content/media files for campaigns"""
    __tablename__ = "campaign_content"
    
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    
    # Content Details
    content_type = Column(String(50))  # image, video, text, link
    file_url = Column(String(100))
    file_name = Column(String(100))
    caption = Column(Text)
    hashtags = Column(Text)
    
    # Metadata
    is_primary = Column(Boolean, default=False)  # Primary campaign image/video
    order = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    campaign = relationship("Campaign", back_populates="content")


class PostingProof(Base):
    """Proof of influencer posting content"""
    __tablename__ = "posting_proofs"
    
    id = Column(Integer, primary_key=True, index=True)
    influencer_campaign_id = Column(Integer, ForeignKey("influencer_campaigns.id"), nullable=False)
    
    # Proof Details
    platform = Column(String(50))  # Where it was posted
    post_url = Column(String(100), nullable=False)  # Link to actual post
    screenshot_url = Column(String(100))  # Screenshot of post
    
    # Content
    caption = Column(Text)
    posted_at = Column(DateTime(timezone=True))  # When it was posted
    
    # Verification
    # status = Column(SQLEnum(PostingProofStatus, native_enum=False, length=20), default=PostingProofStatus.PENDING)
    status = Column(String(50), default="pending")
    verified_at = Column(DateTime(timezone=True))
    verified_by = Column(Integer, ForeignKey("users.id"))  # Admin/Advertiser
    rejection_reason = Column(Text)
    
    # Performance (if available)
    views = Column(Integer, default=0)
    likes = Column(Integer, default=0)
    comments = Column(Integer, default=0)
    shares = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    influencer_campaign = relationship("InfluencerCampaign", back_populates="posting_proofs")
    verifier = relationship("User", foreign_keys=[verified_by])


class CampaignAnalytics(Base):
    """Aggregated analytics for campaigns"""
    __tablename__ = "campaign_analytics"
    
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False, unique=True)
    
    # Reach & Engagement
    total_reach = Column(Integer, default=0)
    total_impressions = Column(Integer, default=0)
    total_engagement = Column(Integer, default=0)
    
    # Social Metrics
    total_likes = Column(Integer, default=0)
    total_comments = Column(Integer, default=0)
    total_shares = Column(Integer, default=0)
    total_views = Column(Integer, default=0)
    
    # Calculated Metrics
    engagement_rate = Column(Float, default=0.0)
    ctr = Column(Float, default=0.0)  # Click-through rate
    roi = Column(Float, default=0.0)  # Return on investment
    
    # Participant Stats
    total_applicants = Column(Integer, default=0)
    accepted_influencers = Column(Integer, default=0)
    completed_influencers = Column(Integer, default=0)
    
    # Timestamps
    last_updated = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # Relationships
    campaign = relationship("Campaign", back_populates="analytics")
