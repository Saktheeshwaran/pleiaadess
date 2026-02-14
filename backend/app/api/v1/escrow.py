"""
Escrow and Dispute API Endpoints
Handles secure payments and conflict resolution
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import and_
from datetime import datetime, timedelta
from typing import Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.api.v1.auth import get_current_user
from app.models.user import User
from app.models.campaign import Campaign, InfluencerCampaign

router = APIRouter()


# ==================== Pydantic Schemas ====================

class EscrowCreate(BaseModel):
    campaign_id: int
    influencer_id: int
    agreed_amount: float


class DisputeCreate(BaseModel):
    campaign_id: int
    reason: str
    description: str
    evidence_urls: Optional[str] = None


class DisputeResolve(BaseModel):
    resolution: str  # "favor_advertiser" or "favor_influencer" or "partial"
    resolution_notes: str
    resolution_amount: Optional[float] = None


# ==================== Platform Fee Configuration ====================

PLATFORM_FEE_PERCENTAGE = 0.15  # 15%
MIN_POSTING_DAYS = 7  # Content must stay up for 7 days


def calculate_payment_split(agreed_amount: float) -> dict:
    """Calculate payment split between platform and influencer"""
    platform_fee = round(agreed_amount * PLATFORM_FEE_PERCENTAGE, 2)
    influencer_amount = round(agreed_amount - platform_fee, 2)
    
    return {
        "agreed_amount": agreed_amount,
        "platform_fee": platform_fee,
        "platform_fee_percentage": PLATFORM_FEE_PERCENTAGE * 100,
        "influencer_amount": influencer_amount,
        "currency": "INR"
    }


# ==================== Escrow Endpoints ====================

@router.post("/escrow/fund")
async def fund_escrow(
    escrow_data: EscrowCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Advertiser funds escrow for a campaign assignment"""
    if current_user.role != "advertiser":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can fund escrow"
        )
    
    # Verify campaign ownership
    campaign = db.query(Campaign).filter(
        and_(
            Campaign.id == escrow_data.campaign_id,
            Campaign.advertiser_id == current_user.id
        )
    ).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found or you don't own it"
        )
    
    # Calculate split
    split = calculate_payment_split(escrow_data.agreed_amount)
    
    # In production, this would integrate with payment gateway
    # For now, return success with details
    return {
        "status": "funded",
        "escrow_id": f"ESC-{campaign.id}-{escrow_data.influencer_id}",
        **split,
        "min_posting_days": MIN_POSTING_DAYS,
        "auto_release_date": (datetime.utcnow() + timedelta(days=MIN_POSTING_DAYS + 3)).isoformat(),
        "message": "Escrow funded. Payment will be released after proof approval and minimum posting period."
    }


@router.get("/escrow/{campaign_id}")
async def get_escrow_status(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get escrow status for a campaign"""
    # Check if user is part of this campaign
    participation = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        )
    ).first()
    
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not participation and (not campaign or campaign.advertiser_id != current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You don't have access to this campaign's escrow"
        )
    
    # Return escrow details
    agreed_price = float(participation.agreed_price) if participation and participation.agreed_price else 0
    split = calculate_payment_split(agreed_price) if agreed_price > 0 else None
    
    return {
        "campaign_id": campaign_id,
        "status": "funded" if participation and participation.status in ["accepted", "active"] else "pending",
        "payment_split": split,
        "min_posting_days": MIN_POSTING_DAYS,
        "release_conditions": {
            "proof_approved": participation.status == "approved" if participation else False,
            "min_posting_period_met": False,  # Would check actual posting date
            "no_active_disputes": True
        }
    }


# ==================== Dispute Endpoints ====================

@router.post("/disputes")
async def create_dispute(
    dispute_data: DisputeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a dispute for a campaign"""
    # Verify user is part of campaign
    campaign = db.query(Campaign).filter(Campaign.id == dispute_data.campaign_id).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    participation = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == dispute_data.campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        )
    ).first()
    
    is_advertiser = campaign.advertiser_id == current_user.id
    is_influencer = participation is not None
    
    if not is_advertiser and not is_influencer:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You must be part of this campaign to raise a dispute"
        )
    
    # Determine who the dispute is against
    against_id = participation.influencer_id if is_advertiser else campaign.advertiser_id
    
    # Valid dispute reasons
    valid_reasons = [
        "fake_proof", "content_deleted", "quality_issue", 
        "no_delivery", "wrong_platform", "missed_deadline",
        "payment_issue", "other"
    ]
    
    if dispute_data.reason not in valid_reasons:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid reason. Must be one of: {', '.join(valid_reasons)}"
        )
    
    # Create dispute (in production, save to database)
    dispute_id = f"DSP-{dispute_data.campaign_id}-{datetime.now().strftime('%Y%m%d%H%M%S')}"
    
    return {
        "dispute_id": dispute_id,
        "status": "open",
        "campaign_id": dispute_data.campaign_id,
        "raised_by": current_user.email,
        "reason": dispute_data.reason,
        "description": dispute_data.description,
        "created_at": datetime.utcnow().isoformat(),
        "estimated_resolution": "3-5 business days",
        "message": "Your dispute has been submitted. Our team will review and respond within 3-5 business days."
    }


@router.get("/disputes")
async def list_my_disputes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all disputes for current user"""
    # In production, query from database
    return {
        "disputes": [],
        "total": 0,
        "message": "No active disputes"
    }


@router.get("/disputes/{dispute_id}")
async def get_dispute(
    dispute_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get dispute details"""
    # In production, query from database
    raise HTTPException(status_code=404, detail="Dispute not found")


# ==================== Trust Score Endpoints ====================

@router.get("/trust-score")
async def get_my_trust_score(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's trust score"""
    from app.services.fraud_detection import FraudDetectionService
    
    fraud_service = FraudDetectionService(db)
    trust_data = fraud_service.calculate_user_trust_score(current_user)
    
    return {
        "user_id": current_user.id,
        "email": current_user.email,
        **trust_data
    }


@router.get("/payment-split")
async def calculate_split(
    amount: float
):
    """Calculate payment split for a given amount"""
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
    
    return calculate_payment_split(amount)
