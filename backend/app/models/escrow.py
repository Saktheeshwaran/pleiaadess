"""
Escrow Payment System
Holds payments securely until work is verified and approved
"""
from enum import Enum
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base


class EscrowStatus(str, Enum):
    """Escrow payment states"""
    PENDING = "pending"           # Waiting for advertiser to fund
    FUNDED = "funded"             # Money held in escrow
    RELEASED = "released"         # Released to influencer
    REFUNDED = "refunded"         # Returned to advertiser
    DISPUTED = "disputed"         # Under dispute resolution
    CANCELLED = "cancelled"       # Campaign cancelled


class DisputeStatus(str, Enum):
    """Dispute resolution states"""
    OPEN = "open"
    INVESTIGATING = "investigating"
    RESOLVED_ADVERTISER = "resolved_advertiser"  # Favor advertiser (refund)
    RESOLVED_INFLUENCER = "resolved_influencer"  # Favor influencer (release)
    CLOSED = "closed"


class EscrowPayment(Base):
    """Escrow payment record for secure transactions"""
    __tablename__ = "escrow_payments"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # References
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    influencer_campaign_id = Column(Integer, ForeignKey("influencer_campaigns.id"), nullable=False)
    advertiser_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    influencer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Amounts
    agreed_amount = Column(Float, nullable=False)           # Full agreed price
    platform_fee = Column(Float, default=0)                 # 15% platform fee
    influencer_amount = Column(Float, nullable=False)       # Amount influencer receives
    
    # Status
    status = Column(String(50), default=EscrowStatus.PENDING.value)
    
    # Timestamps
    funded_at = Column(DateTime(timezone=True))             # When advertiser funded
    released_at = Column(DateTime(timezone=True))           # When released to influencer
    refunded_at = Column(DateTime(timezone=True))           # When refunded to advertiser
    
    # Release conditions
    proof_approved = Column(DateTime(timezone=True))        # When proof was approved
    min_posting_period_end = Column(DateTime(timezone=True)) # Content must stay posted until
    auto_release_at = Column(DateTime(timezone=True))       # Auto-release date (if no disputes)
    
    # Transaction references
    funding_transaction_id = Column(String(100))
    release_transaction_id = Column(String(100))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class Dispute(Base):
    """Dispute resolution for campaign conflicts"""
    __tablename__ = "disputes"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # References
    escrow_id = Column(Integer, ForeignKey("escrow_payments.id"), nullable=False)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    raised_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    against_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Dispute details
    reason = Column(String(100), nullable=False)  # Category: fake_proof, no_delivery, quality_issue, etc.
    description = Column(Text, nullable=False)
    evidence_urls = Column(Text)  # JSON array of evidence URLs
    
    # Status
    status = Column(String(50), default=DisputeStatus.OPEN.value)
    
    # Resolution
    assigned_admin_id = Column(Integer, ForeignKey("users.id"))
    resolution_notes = Column(Text)
    resolution_amount = Column(Float)  # Partial refund/release if applicable
    resolved_at = Column(DateTime(timezone=True))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class ContentPostingRequirement(Base):
    """Enforces minimum posting period for content"""
    __tablename__ = "content_posting_requirements"
    
    id = Column(Integer, primary_key=True, index=True)
    
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    influencer_campaign_id = Column(Integer, ForeignKey("influencer_campaigns.id"), nullable=False)
    
    # Requirements
    min_posting_days = Column(Integer, default=7)           # Minimum days content must stay up
    must_include_tags = Column(Text)                        # Required hashtags (#Ad, #Sponsored)
    must_mention_brand = Column(String(100))                # Brand handle to mention
    
    # Verification
    last_verified_at = Column(DateTime(timezone=True))
    verification_status = Column(String(50), default="pending")  # pending, verified, violation
    violation_reason = Column(Text)
    
    # Timestamps
    posting_deadline = Column(DateTime(timezone=True))
    content_must_stay_until = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# Platform fee configuration
PLATFORM_FEE_PERCENTAGE = 0.15  # 15%


def calculate_payment_split(agreed_amount: float) -> dict:
    """Calculate payment split between platform and influencer"""
    platform_fee = round(agreed_amount * PLATFORM_FEE_PERCENTAGE, 2)
    influencer_amount = round(agreed_amount - platform_fee, 2)
    
    return {
        "agreed_amount": agreed_amount,
        "platform_fee": platform_fee,
        "platform_fee_percentage": PLATFORM_FEE_PERCENTAGE * 100,
        "influencer_amount": influencer_amount
    }
