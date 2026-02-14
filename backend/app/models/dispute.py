"""
Dispute resolution models
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Float, Boolean, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class DisputeType(str, enum.Enum):
    """Type of dispute"""
    PAYMENT = "payment"  # Payment related
    QUALITY = "quality"  # Content quality issues
    DEADLINE = "deadline"  # Missed deadlines
    COMMUNICATION = "communication"  # Communication issues
    FRAUD = "fraud"  # Fraudulent activity
    TERMS_VIOLATION = "terms_violation"  # Terms of service violation
    OTHER = "other"  # Other issues


class DisputeStatus(str, enum.Enum):
    """Dispute lifecycle status"""
    OPEN = "open"  # Just filed
    UNDER_REVIEW = "under_review"  # Being reviewed
    PENDING_EVIDENCE = "pending_evidence"  # Waiting for evidence
    IN_MEDIATION = "in_mediation"  # Manual mediation
    RESOLVED = "resolved"  # Resolved
    CLOSED = "closed"  # Closed without resolution
    ESCALATED = "escalated"  # Escalated to higher authority


class DisputePriority(str, enum.Enum):
    """Dispute priority level"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class DisputeResolution(str, enum.Enum):
    """How dispute was resolved"""
    REFUND_FULL = "refund_full"  # Full refund to advertiser
    REFUND_PARTIAL = "refund_partial"  # Partial refund
    PAYMENT_RELEASED = "payment_released"  # Payment released to influencer
    COMPENSATION = "compensation"  # Compensation awarded
    NO_ACTION = "no_action"  # No action taken
    BOTH_WARNED = "both_warned"  # Both parties warned
    USER_SUSPENDED = "user_suspended"  # User suspended/banned


class Dispute(Base):
    """Main dispute model"""
    __tablename__ = "disputes"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Parties
    filed_by = Column(Integer, ForeignKey("users.id"), nullable=False)  # Who filed
    filed_against = Column(Integer, ForeignKey("users.id"), nullable=False)  # Against whom
    
    # Related entities
    campaign_id = Column(Integer, ForeignKey("campaigns.id"))
    escrow_id = Column(Integer, ForeignKey("escrows.id"))
    transaction_id = Column(Integer, ForeignKey("transactions.id"))
    
    # Dispute details
    dispute_type = Column(SQLEnum(DisputeType), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    
    # Amount in dispute (if applicable)
    disputed_amount = Column(Float)
    
    # Status & Priority
    status = Column(SQLEnum(DisputeStatus), default=DisputeStatus.OPEN)
    priority = Column(SQLEnum(DisputePriority), default=DisputePriority.MEDIUM)
    
    # Assignment
    assigned_to = Column(Integer, ForeignKey("users.id"))  # Admin/mediator
    assigned_at = Column(DateTime(timezone=True))
    
    # AI Analysis
    ai_analysis = Column(Text)  # AI-generated analysis
    ai_suggested_resolution = Column(SQLEnum(DisputeResolution))
    ai_confidence_score = Column(Float)  # 0-1
    
    # Resolution
    resolution_type = Column(SQLEnum(DisputeResolution))
    resolution_details = Column(Text)
    resolved_by = Column(Integer, ForeignKey("users.id"))  # Admin who resolved
    resolved_at = Column(DateTime(timezone=True))
    
    # Refund/Compensation
    refund_amount = Column(Float, default=0.0)
    compensation_amount = Column(Float, default=0.0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    closed_at = Column(DateTime(timezone=True))
    
    # Relationships
    filer = relationship("User", foreign_keys=[filed_by], backref="disputes_filed")
    defendant = relationship("User", foreign_keys=[filed_against], backref="disputes_against")
    campaign = relationship("Campaign", backref="disputes")
    assignee = relationship("User", foreign_keys=[assigned_to])
    resolver = relationship("User", foreign_keys=[resolved_by])
    evidence = relationship("DisputeEvidence", back_populates="dispute")
    messages = relationship("DisputeMessage", back_populates="dispute")
    timeline = relationship("DisputeTimeline", back_populates="dispute")


class DisputeEvidence(Base):
    """Evidence submitted for dispute"""
    __tablename__ = "dispute_evidence"
    
    id = Column(Integer, primary_key=True, index=True)
    dispute_id = Column(Integer, ForeignKey("disputes.id"), nullable=False)
    submitted_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Evidence details
    evidence_type = Column(String(50))  # screenshot, document, link, text
    file_url = Column(String(100))
    file_name = Column(String(100))
    description = Column(Text)
    
    # Verification
    is_verified = Column(Boolean, default=False)
    verified_by = Column(Integer, ForeignKey("users.id"))
    verified_at = Column(DateTime(timezone=True))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    dispute = relationship("Dispute", back_populates="evidence")
    submitter = relationship("User", foreign_keys=[submitted_by])
    verifier = relationship("User", foreign_keys=[verified_by])


class DisputeMessage(Base):
    """Messages/communication in dispute"""
    __tablename__ = "dispute_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    dispute_id = Column(Integer, ForeignKey("disputes.id"), nullable=False)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Message
    message = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=False)  # Internal admin notes
    
    # Attachments
    attachments = Column(Text)  # JSON list of file URLs
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    read_at = Column(DateTime(timezone=True))
    
    # Relationships
    dispute = relationship("Dispute", back_populates="messages")
    sender = relationship("User", backref="dispute_messages")


class DisputeTimeline(Base):
    """Timeline of dispute events"""
    __tablename__ = "dispute_timeline"
    
    id = Column(Integer, primary_key=True, index=True)
    dispute_id = Column(Integer, ForeignKey("disputes.id"), nullable=False)
    
    # Event details
    event_type = Column(String(50))  # filed, evidence_added, status_changed, resolved, etc.
    event_description = Column(Text)
    
    # Actor
    actor_id = Column(Integer, ForeignKey("users.id"))  # Who performed the action
    
    # Metadata
    extra_data = Column(Text)  # JSON metadata
    
    # Timestamp
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    dispute = relationship("Dispute", back_populates="timeline")
    actor = relationship("User", backref="dispute_actions")


class DisputeSettings(Base):
    """Platform-wide dispute settings"""
    __tablename__ = "dispute_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Auto-resolution settings
    ai_auto_resolve_enabled = Column(Boolean, default=True)
    ai_confidence_threshold = Column(Float, default=0.85)  # Min confidence for auto-resolve
    
    # Timeframes
    max_response_time_hours = Column(Integer, default=48)  # Max time to respond
    auto_escalate_after_days = Column(Integer, default=7)  # Auto-escalate if unresolved
    
    # Limits
    max_disputes_per_user_month = Column(Integer, default=5)
    max_active_disputes_per_user = Column(Integer, default=3)
    
    # Penalties
    false_dispute_penalty = Column(Float, default=500.0)  # Penalty for false disputes
    
    # Admin settings
    require_admin_approval_high_value = Column(Boolean, default=True)
    high_value_threshold = Column(Float, default=50000.0)  # Amount requiring approval
    
    # Timestamps
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
