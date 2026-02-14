"""
Campaign management API endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.storage import FileStorageService
from app.models.user import User
from app.models.campaign import (
    Campaign,
    CampaignStatus,
    InfluencerCampaign,
    InfluencerCampaignStatus,
    CampaignContent,
    PostingProof,
    PostingProofStatus,
    CampaignAnalytics
)
from app.schemas.campaign import (
    CampaignCreate,
    CampaignUpdate,
    CampaignResponse,
    CampaignListResponse,
    InfluencerCampaignApply,
    InfluencerCampaignUpdate,
    InfluencerCampaignResponse,
    CampaignContentCreate,
    CampaignContentResponse,
    PostingProofCreate,
    PostingProofUpdate,
    PostingProofResponse,
    CampaignAnalyticsResponse,
    CampaignDashboardStats,
    InfluencerDashboardStats
)

router = APIRouter()
storage_service = FileStorageService()


# ==================== Campaign CRUD ====================

@router.post("/campaigns", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)
async def create_campaign(
    campaign_data: CampaignCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new campaign (advertisers only)"""
    if current_user.role != "advertiser" and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can create campaigns"
        )
    
    campaign = Campaign(
        advertiser_id=current_user.id,
        **campaign_data.dict()
    )
    
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    
    # Create analytics record
    analytics = CampaignAnalytics(campaign_id=campaign.id)
    db.add(analytics)
    db.commit()
    
    return campaign


@router.get("/campaigns", response_model=CampaignListResponse)
async def list_campaigns(
    status_filter: Optional[CampaignStatus] = Query(None),
    category: Optional[str] = Query(None),
    min_budget: Optional[float] = Query(None, ge=0),
    max_budget: Optional[float] = Query(None, ge=0),
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List campaigns
    
    For influencers: Show public open campaigns they can apply to
    For advertisers: Show their own campaigns
    For admins: Show all campaigns
    """
    query = db.query(Campaign)
    
    # Role-based filtering
    if current_user.role == "advertiser":
        query = query.filter(Campaign.advertiser_id == current_user.id)
    elif current_user.role == "influencer":
        query = query.filter(
            Campaign.status == "active"  # Use string literal for reliable comparison
        )
    # Admins see all
    
    # Apply filters
    if status_filter:
        query = query.filter(Campaign.status == status_filter)
    
    if category:
        query = query.filter(Campaign.category == category)
    
    if min_budget:
        query = query.filter(Campaign.budget >= min_budget)
    
    if max_budget:
        query = query.filter(Campaign.budget <= max_budget)
    
    if search:
        query = query.filter(
            or_(
                Campaign.title.ilike(f"%{search}%"),
                Campaign.description.ilike(f"%{search}%")
            )
        )
    
    # Get total count
    total = query.count()
    
    # Paginate
    skip = (page - 1) * page_size
    campaigns = query.order_by(Campaign.created_at.desc()).offset(skip).limit(page_size).all()
    
    return CampaignListResponse(
        campaigns=campaigns,
        total=total,
        page=page,
        page_size=page_size,
        has_more=skip + page_size < total
    )


@router.get("/campaigns/{campaign_id}", response_model=CampaignResponse)
async def get_campaign(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get campaign details"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    # Check access
    # Deny if: Not owner AND not admin AND (it's a draft AND user is not assigned to it)
    if campaign.advertiser_id != current_user.id and current_user.role != "admin":
        if campaign.status == "draft":
            # Check if this specific influencer is invited/assigned
            assignment = db.query(InfluencerCampaign).filter(
                InfluencerCampaign.campaign_id == campaign_id,
                InfluencerCampaign.influencer_id == current_user.id
            ).first()
            if not assignment:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied to draft campaign"
                )
    
    # If user is an influencer, fetch their specific assignment details
    if current_user.role == "influencer":
        assignment = db.query(InfluencerCampaign).filter(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        ).first()
        # Set the dynamic attribute for Pydantic to pick up
        setattr(campaign, "influencer_assignment", assignment)
    
    # If user is advertiser (owner) or admin, fetch all participants
    if campaign.advertiser_id == current_user.id or current_user.role == "admin":
        participants = db.query(InfluencerCampaign).filter(
            InfluencerCampaign.campaign_id == campaign_id
        ).all()
        # Include influencer name/email for each participant
        for p in participants:
            if p.influencer:
                setattr(p, "influencer_name", p.influencer.full_name)
                setattr(p, "influencer_email", p.influencer.email)
            if campaign:
                setattr(p, "campaign_title", campaign.title)
        setattr(campaign, "participants", participants)
    
    return campaign


@router.put("/campaigns/{campaign_id}", response_model=CampaignResponse)
async def update_campaign(
    campaign_id: int,
    campaign_data: CampaignUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update campaign (owner only)"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    if campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only campaign owner can update"
        )
    
    # Update fields
    update_data = campaign_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(campaign, field, value)
    
    db.commit()
    db.refresh(campaign)
    
    return campaign


@router.post("/campaigns/{campaign_id}/publish")
async def publish_campaign(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Publish a campaign (make it open for applications)"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    if campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only campaign owner can publish"
        )
    
    if campaign.status != CampaignStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only draft campaigns can be published"
        )
    
    campaign.status = CampaignStatus.ACTIVE
    # campaign.published_at = datetime.utcnow() -> removed from model
    
    db.commit()
    db.refresh(campaign)
    
    return {"message": "Campaign published successfully", "campaign": campaign}


@router.delete("/campaigns/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_campaign(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete campaign (owner only, only if draft or no participants)"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    if campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only campaign owner can delete"
        )
    
    # Check if has participants
    participant_count = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.campaign_id == campaign_id
    ).count()
    
    if participant_count > 0 and campaign.status != CampaignStatus.DRAFT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete campaign with participants"
        )
    
    db.delete(campaign)
    db.commit()
    
    return None


@router.post("/campaigns/{campaign_id}/invite/{influencer_id}")
async def invite_influencer_to_campaign(
    campaign_id: int,
    influencer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Invite an influencer to a campaign (campaign owner only)"""
    # 1. Basic checks with minimal object attachment
    campaign_data = db.query(Campaign.id, Campaign.advertiser_id, Campaign.budget).filter(Campaign.id == campaign_id).first()
    
    if not campaign_data:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    if campaign_data.advertiser_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not the campaign owner")
        
    # 2. Check if already exists
    existing = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.campaign_id == campaign_id,
        InfluencerCampaign.influencer_id == influencer_id
    ).first()
    
    if existing:
        return {"message": "Already invited", "status": existing.status}
    
    # 3. Calculate price (simplified)
    price = 0.0 # Default/Negotiable
            
    # 4. Create record
    try:
        new_invite = InfluencerCampaign(
            campaign_id=campaign_id,
            influencer_id=influencer_id,
            status=InfluencerCampaignStatus.INVITED,
            agreed_price=float(price),
            application_message="Invited by brand"
        )
        db.add(new_invite)
        db.commit()
        return {"message": "Success", "status": "invited"}
    except Exception as e:
        db.rollback()
        print(f"CRITICAL ERROR in invite: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== Influencer Participation ====================

@router.post("/campaigns/{campaign_id}/apply")
async def apply_to_campaign(
    campaign_id: int,
    application: InfluencerCampaignApply,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Influencer applies to campaign"""
    if current_user.role != "influencer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can apply to campaigns"
        )
    
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    if campaign.status != "active":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Campaign is not accepting applications"
        )
    
    # Check if already applied
    existing = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        )
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already applied to this campaign"
        )
    
    # Create application
    influencer_campaign = InfluencerCampaign(
        campaign_id=campaign_id,
        influencer_id=current_user.id,
        application_message=application.application_message,
        proposed_content=application.proposed_content,
        agreed_price=application.proposed_price or 0.0,
        status="applied"
    )
    
    # Auto-accept removed
    # if campaign.auto_accept:
    #     influencer_campaign.status = "accepted"
    #     influencer_campaign.accepted_at = datetime.utcnow()
    
    db.add(influencer_campaign)
    
    # Update analytics
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign_id
    ).first()
    if analytics:
        analytics.total_applicants += 1
        # if campaign.auto_accept:
        #     analytics.accepted_influencers += 1
    
    db.commit()
    db.refresh(influencer_campaign)
    
    return {
        "id": influencer_campaign.id,
        "campaign_id": influencer_campaign.campaign_id,
        "influencer_id": influencer_campaign.influencer_id,
        "status": influencer_campaign.status,
        "message": "Application submitted successfully!"
    }


@router.get("/campaigns/{campaign_id}/applicants", response_model=List[InfluencerCampaignResponse])
async def get_campaign_applicants(
    campaign_id: int,
    status_filter: Optional[InfluencerCampaignStatus] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all applicants for a campaign (campaign owner only)"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    if campaign.advertiser_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only campaign owner can view applicants"
        )
    
    query = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.campaign_id == campaign_id
    )
    
    if status_filter:
        query = query.filter(InfluencerCampaign.status == status_filter)
    
    applicants = query.order_by(InfluencerCampaign.created_at.desc()).all()
    
    # Build response with influencer names
    results = []
    for app in applicants:
        # Get influencer user info
        influencer = db.query(User).filter(User.id == app.influencer_id).first()
        
        results.append({
            "id": app.id,
            "campaign_id": app.campaign_id,
            "influencer_id": app.influencer_id,
            "status": app.status,
            "application_message": app.application_message,
            "proposed_content": app.proposed_content,
            "agreed_price": app.agreed_price,
            "accepted_at": app.accepted_at,
            "rejected_at": app.rejected_at,
            "rejection_reason": app.rejection_reason,
            "submitted_at": app.submitted_at,  # Added missing field
            "completed_at": app.completed_at,
            "created_at": app.created_at,
            "updated_at": app.updated_at,
            # Content timeline
            "content_upload_start": app.content_upload_start,
            "content_upload_end": app.content_upload_end,
            # Payment info
            "payment_status": app.payment_status or "pending",
            "payment_amount": app.payment_amount,
            "payment_at": app.payment_at,
            "payment_released_at": app.payment_released_at,
            # Influencer info
            "campaign_title": campaign.title,
            "influencer_name": influencer.full_name if influencer else f"Influencer #{app.influencer_id}",
            "influencer_email": influencer.email if influencer else None,
        })
    
    return results


@router.put("/campaigns/{campaign_id}/applicants/{influencer_id}/accept")
async def accept_influencer(
    campaign_id: int,
    influencer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Accept an influencer application"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign or campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == influencer_id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    influencer_campaign.status = InfluencerCampaignStatus.ACCEPTED
    influencer_campaign.accepted_at = datetime.utcnow()
    
    # If campaign is in draft, move it to active
    if campaign.status == CampaignStatus.DRAFT:
        campaign.status = CampaignStatus.ACTIVE
    
    # Update analytics
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign_id
    ).first()
    if analytics:
        analytics.accepted_influencers += 1
    
    db.commit()
    
    return {"message": "Influencer accepted", "influencer_campaign": influencer_campaign}


@router.put("/campaigns/{campaign_id}/applicants/{influencer_id}/reject")
async def reject_influencer(
    campaign_id: int,
    influencer_id: int,
    rejection_reason: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Reject an influencer application"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign or campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == influencer_id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
    
    influencer_campaign.status = InfluencerCampaignStatus.REJECTED
    influencer_campaign.rejected_at = datetime.utcnow()
    influencer_campaign.rejection_reason = rejection_reason
    
    db.commit()
    
    return {"message": "Influencer rejected"}


# ==================== My Campaigns (Influencer) ====================

@router.get("/my-campaigns", response_model=List[InfluencerCampaignResponse])
async def get_my_campaigns(
    status_filter: Optional[InfluencerCampaignStatus] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get campaigns influencer has applied to or is participating in"""
    if current_user.role != "influencer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can access this endpoint"
        )
    
    query = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.influencer_id == current_user.id
    )
    
    if status_filter:
        query = query.filter(InfluencerCampaign.status == status_filter)
    
    campaigns = query.order_by(InfluencerCampaign.created_at.desc()).all()
    
    # Build response with campaign titles and payment info
    results = []
    for ic in campaigns:
        campaign = db.query(Campaign).filter(Campaign.id == ic.campaign_id).first()
        results.append({
            "id": ic.id,
            "campaign_id": ic.campaign_id,
            "influencer_id": ic.influencer_id,
            "status": ic.status,
            "application_message": ic.application_message,
            "proposed_content": ic.proposed_content,
            "agreed_price": ic.agreed_price,
            "accepted_at": ic.accepted_at,
            "rejected_at": ic.rejected_at,
            "rejection_reason": ic.rejection_reason,
            "submitted_at": ic.submitted_at,  # Added missing field
            "completed_at": ic.completed_at,
            "created_at": ic.created_at,
            "updated_at": ic.updated_at,
            "content_upload_start": ic.content_upload_start,
            "content_upload_end": ic.content_upload_end,
            "payment_status": ic.payment_status or "pending",
            "payment_amount": ic.payment_amount,
            "payment_at": ic.payment_at,
            "payment_released_at": ic.payment_released_at,
            "campaign_title": campaign.title if campaign else "Unknown Campaign",
            "campaign_description": campaign.description if campaign else "",
            "campaign_budget": campaign.budget if campaign else 0,
            "campaign_category": campaign.category if campaign else "General",
            "influencer_name": current_user.full_name,
            "influencer_email": current_user.email,
        })
    
    return results


class AcceptInvitationRequest(BaseModel):
    content_upload_start: str  # ISO date string
    content_upload_end: str    # ISO date string


@router.put("/campaigns/{campaign_id}/accept")
async def influencer_accept_invitation(
    campaign_id: int,
    accept_data: AcceptInvitationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Influencer accepts a campaign invitation with content upload dates.
    This triggers the payment requirement for the brand.
    """
    if current_user.role != "influencer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can accept invitations"
        )
    
    # Find the invitation
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found"
        )
    
    # If already accepted, return success (Idempotent)
    if influencer_campaign.status == InfluencerCampaignStatus.ACCEPTED:
        return {
            "message": "Invitation already accepted",
            "status": "accepted",
            "payment_status": influencer_campaign.payment_status or "pending",
            "content_upload_start": influencer_campaign.content_upload_start,
            "content_upload_end": influencer_campaign.content_upload_end,
            "agreed_price": influencer_campaign.agreed_price
        }

    if influencer_campaign.status != InfluencerCampaignStatus.INVITED and influencer_campaign.status != InfluencerCampaignStatus.APPLIED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot accept invitation with status: {influencer_campaign.status}"
        )
    
    # Get campaign for pricing
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    if not campaign:
         raise HTTPException(status_code=404, detail="Campaign not found")
    
    # Update the invitation with acceptance
    influencer_campaign.status = InfluencerCampaignStatus.ACCEPTED
    influencer_campaign.accepted_at = datetime.utcnow()
    
    # If campaign is in draft, move it to active
    if campaign.status == CampaignStatus.DRAFT:
        campaign.status = CampaignStatus.ACTIVE
    
    # Handle date parsing safely (handles both YYYY-MM-DD and full ISO strings)
    try:
        from datetime import date as py_date
        if len(accept_data.content_upload_start) >= 10:
            date_part = accept_data.content_upload_start[:10]
            influencer_campaign.content_upload_start = datetime.combine(py_date.fromisoformat(date_part), datetime.min.time())
        
        if len(accept_data.content_upload_end) >= 10:
            date_part = accept_data.content_upload_end[:10]
            influencer_campaign.content_upload_end = datetime.combine(py_date.fromisoformat(date_part), datetime.min.time())
    except Exception as e:
        print(f"Date parsing error: {str(e)}")
        # Fallback to current time if parsing fails but don't crash
        if not influencer_campaign.content_upload_start:
            influencer_campaign.content_upload_start = datetime.utcnow()
        if not influencer_campaign.content_upload_end:
            influencer_campaign.content_upload_end = datetime.utcnow()

    influencer_campaign.payment_status = "pending"  # Waiting for brand payment
    
    # Fix: Use campaign budget as default if agreed_price is 0 or not set
    if not influencer_campaign.agreed_price or influencer_campaign.agreed_price <= 0:
        influencer_campaign.agreed_price = campaign.budget
    
    # Update analytics
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign_id
    ).first()
    if analytics:
        analytics.accepted_influencers += 1
    
    db.commit()
    db.refresh(influencer_campaign)
    
    return {
        "message": "Invitation accepted! The brand will be notified to make payment.",
        "status": "accepted",
        "payment_status": "pending",
        "content_upload_start": influencer_campaign.content_upload_start,
        "content_upload_end": influencer_campaign.content_upload_end,
        "agreed_price": influencer_campaign.agreed_price
    }


@router.put("/campaigns/{campaign_id}/reject")
async def influencer_reject_invitation(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Influencer rejects a campaign invitation."""
    if current_user.role != "influencer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can reject invitations"
        )
    
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found"
        )
    
    influencer_campaign.status = InfluencerCampaignStatus.REJECTED
    influencer_campaign.rejected_at = datetime.utcnow()
    
    db.commit()
    
    return {"message": "Invitation declined"}


# ==================== Brand Payment ====================

@router.post("/campaigns/{campaign_id}/influencer/{influencer_id}/pay")
async def make_payment_for_influencer(
    campaign_id: int,
    influencer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Brand makes payment for an accepted influencer.
    Payment is held in escrow until work is approved.
    """
    if current_user.role != "advertiser":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can make payments"
        )
    
    # Get campaign
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign or campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    # Get influencer campaign
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == influencer_id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer not found in campaign"
        )
    
    if influencer_campaign.status != InfluencerCampaignStatus.ACCEPTED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Influencer must accept invitation first. Current status: {influencer_campaign.status}"
        )
    
    if influencer_campaign.payment_status == "paid":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment already made for this influencer"
        )
    
    # Process payment (simulated - in production, integrate with payment gateway)
    payment_amount = influencer_campaign.agreed_price
    
    # Update payment status
    influencer_campaign.payment_status = "paid"
    influencer_campaign.payment_amount = payment_amount
    influencer_campaign.payment_at = datetime.utcnow()
    influencer_campaign.status = InfluencerCampaignStatus.ACTIVE  # Influencer can now start working
    
    db.commit()
    db.refresh(influencer_campaign)
    
    # Get influencer name
    influencer = db.query(User).filter(User.id == influencer_id).first()
    
    return {
        "message": f"Payment of ₹{payment_amount:,.2f} held in escrow for {influencer.full_name if influencer else 'influencer'}",
        "payment_status": "paid",
        "amount": payment_amount,
        "influencer_status": "active",
        "content_upload_start": influencer_campaign.content_upload_start,
        "content_upload_end": influencer_campaign.content_upload_end
    }


@router.post("/campaigns/{campaign_id}/influencer/{influencer_id}/release-payment")
async def release_payment_to_influencer(
    campaign_id: int,
    influencer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Brand releases payment to influencer after approving work.
    """
    if current_user.role != "advertiser":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can release payments"
        )
    
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign or campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == influencer_id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer not found in campaign"
        )
    
    if influencer_campaign.payment_status != "paid":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No payment to release"
        )
    
    # Release payment (simulated)
    influencer_campaign.payment_status = "released"
    influencer_campaign.payment_released_at = datetime.utcnow()
    influencer_campaign.status = InfluencerCampaignStatus.COMPLETED
    influencer_campaign.completed_at = datetime.utcnow()
    
    # Update analytics
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign_id
    ).first()
    if analytics:
        analytics.completed_influencers += 1
    
    db.commit()
    
    return {
        "message": f"Payment of ₹{influencer_campaign.payment_amount:,.2f} released to influencer",
        "payment_status": "released",
        "influencer_status": "completed"
    }


# ==================== Posting Proof ====================

from fastapi import Form

@router.post("/campaigns/{campaign_id}/proof", response_model=PostingProofResponse)
async def submit_posting_proof(
    campaign_id: int,
    platform: str = Form(...),
    post_url: str = Form(...),
    caption: Optional[str] = Form(None),
    views: int = Form(0),
    likes: int = Form(0),
    comments: int = Form(0),
    shares: int = Form(0),
    posted_at: Optional[str] = Form(None),
    screenshot: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit proof of posting content"""
    # Get influencer_campaign
    influencer_campaign = db.query(InfluencerCampaign).filter(
        and_(
            InfluencerCampaign.campaign_id == campaign_id,
            InfluencerCampaign.influencer_id == current_user.id
        )
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Not participating in this campaign"
        )
    
    if influencer_campaign.status not in [InfluencerCampaignStatus.ACCEPTED, InfluencerCampaignStatus.ACTIVE]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Must be accepted or active to submit proof. Current status: {influencer_campaign.status}"
        )
    
    # Upload screenshot if provided
    screenshot_url = None
    if screenshot:
        file_url, file_name, file_size = await storage_service.upload_file(
            screenshot,
            category="proofs",
            user_id=current_user.id,
            allowed_types=["image/jpeg", "image/png", "image/webp"]
        )
        screenshot_url = file_url
    
    # Create proof
    proof = PostingProof(
        influencer_campaign_id=influencer_campaign.id,
        platform=platform,
        post_url=post_url,
        screenshot_url=screenshot_url,
        caption=caption,
        posted_at=datetime.fromisoformat(posted_at) if posted_at else datetime.utcnow(),
        views=views,
        likes=likes,
        comments=comments,
        shares=shares
    )
    
    db.add(proof)
    
    # Update status
    influencer_campaign.status = InfluencerCampaignStatus.SUBMITTED
    influencer_campaign.submitted_at = datetime.utcnow()
    
    db.commit()
    db.refresh(proof)
    
    return proof


@router.get("/campaigns/{campaign_id}/proofs", response_model=List[PostingProofResponse])
async def get_campaign_proofs(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all posting proofs for a campaign"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    # Get all influencer campaigns for this campaign
    influencer_campaign_ids = db.query(InfluencerCampaign.id).filter(
        InfluencerCampaign.campaign_id == campaign_id
    ).all()
    
    ids = [ic[0] for ic in influencer_campaign_ids]
    
    proofs = db.query(PostingProof).filter(
        PostingProof.influencer_campaign_id.in_(ids)
    ).all()
    
    return proofs


@router.put("/proofs/{proof_id}/verify")
async def verify_posting_proof(
    proof_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verify posting proof (campaign owner or admin)"""
    proof = db.query(PostingProof).filter(PostingProof.id == proof_id).first()
    
    if not proof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Proof not found"
        )
    
    # Get campaign
    influencer_campaign = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.id == proof.influencer_campaign_id
    ).first()
    
    campaign = db.query(Campaign).filter(
        Campaign.id == influencer_campaign.campaign_id
    ).first()
    
    if campaign.advertiser_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    proof.status = PostingProofStatus.APPROVED
    proof.verified_at = datetime.utcnow()
    proof.verified_by = current_user.id
    
    # Update influencer campaign status
    influencer_campaign.status = InfluencerCampaignStatus.COMPLETED
    influencer_campaign.completed_at = datetime.utcnow()
    
    # Update analytics
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign.id
    ).first()
    
    if analytics:
        analytics.completed_influencers += 1
        analytics.total_views += proof.views
        analytics.total_likes += proof.likes
        analytics.total_comments += proof.comments
        analytics.total_shares += proof.shares
    
    db.commit()
    
    return {"message": "Proof verified successfully"}


@router.put("/campaigns/{campaign_id}/proof/{proof_id}/approve")
async def approve_proof(
    campaign_id: int,
    proof_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Approve posting proof and release payment to influencer.
    This endpoint combines verification and payment release.
    """
    # Get proof
    proof = db.query(PostingProof).filter(PostingProof.id == proof_id).first()
    
    if not proof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Proof not found"
        )
    
    # Get influencer campaign
    influencer_campaign = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.id == proof.influencer_campaign_id
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign assignment not found"
        )
    
    # Get campaign
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id
    ).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    # Verify advertiser owns the campaign
    if campaign.advertiser_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only campaign owner can approve proofs"
        )
    
    # Approve proof
    proof.status = PostingProofStatus.APPROVED
    proof.verified_at = datetime.utcnow()
    proof.verified_by = current_user.id
    
    # Release payment
    influencer_campaign.payment_status = "released"
    influencer_campaign.payment_released_at = datetime.utcnow()
    influencer_campaign.status = InfluencerCampaignStatus.COMPLETED
    influencer_campaign.completed_at = datetime.utcnow()
    
    # Update campaign analytics
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign_id
    ).first()
    
    if analytics:
        analytics.completed_influencers += 1
        analytics.total_views += (proof.views or 0)
        analytics.total_likes += (proof.likes or 0)
        analytics.total_comments += (proof.comments or 0)
        analytics.total_shares += (proof.shares or 0)
    
    db.commit()
    
    return {
        "message": "Proof approved and payment released!",
        "payment_released": True,
        "amount": influencer_campaign.payment_amount
    }


@router.put("/campaigns/{campaign_id}/proof/{proof_id}/reject")
async def reject_proof(
    campaign_id: int,
    proof_id: int,
    rejection_reason: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reject posting proof and notify influencer.
    """
    # Get proof
    proof = db.query(PostingProof).filter(PostingProof.id == proof_id).first()
    
    if not proof:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Proof not found"
        )
    
    # Get influencer campaign
    influencer_campaign = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.id == proof.influencer_campaign_id
    ).first()
    
    if not influencer_campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign assignment not found"
        )
    
    # Get campaign
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id
    ).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    # Verify advertiser owns the campaign
    if campaign.advertiser_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only campaign owner can reject proofs"
        )
    
    # Reject proof
    proof.status = PostingProofStatus.REJECTED
    proof.verified_at = datetime.utcnow()
    proof.verified_by = current_user.id
    proof.rejection_reason = rejection_reason or "Proof did not meet requirements"
    
    # Set influencer campaign back to active so they can resubmit
    influencer_campaign.status = InfluencerCampaignStatus.ACTIVE
    
    db.commit()
    
    return {
        "message": "Proof rejected. Influencer has been notified.",
        "rejection_reason": proof.rejection_reason
    }


# ==================== Analytics & Dashboard ====================

@router.get("/campaigns/{campaign_id}/analytics", response_model=CampaignAnalyticsResponse)
async def get_campaign_analytics(
    campaign_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get campaign analytics"""
    campaign = db.query(Campaign).filter(Campaign.id == campaign_id).first()
    
    if not campaign:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    analytics = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id == campaign_id
    ).first()
    
    if not analytics:
        # Create if doesn't exist
        analytics = CampaignAnalytics(campaign_id=campaign_id)
        db.add(analytics)
        db.commit()
        db.refresh(analytics)
    
    return analytics


@router.get("/dashboard/stats", response_model=CampaignDashboardStats)
async def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get dashboard statistics for advertiser"""
    if current_user.role != "advertiser":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can access this endpoint"
        )
    
    campaigns = db.query(Campaign).filter(
        Campaign.advertiser_id == current_user.id
    ).all()
    
    total_campaigns = len(campaigns)
    active_campaigns = len([c for c in campaigns if c.status == CampaignStatus.IN_PROGRESS])
    completed_campaigns = len([c for c in campaigns if c.status == CampaignStatus.COMPLETED])
    total_spent = sum([c.budget for c in campaigns if c.status != CampaignStatus.DRAFT])
    
    # Get total applicants
    campaign_ids = [c.id for c in campaigns]
    total_applicants = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.campaign_id.in_(campaign_ids)
    ).count()
    
    # Get analytics
    analytics_list = db.query(CampaignAnalytics).filter(
        CampaignAnalytics.campaign_id.in_(campaign_ids)
    ).all()
    
    total_reach = sum([a.total_reach for a in analytics_list])
    avg_engagement_rate = sum([a.engagement_rate for a in analytics_list]) / len(analytics_list) if analytics_list else 0
    
    return CampaignDashboardStats(
        total_campaigns=total_campaigns,
        active_campaigns=active_campaigns,
        completed_campaigns=completed_campaigns,
        total_spent=total_spent,
        total_applicants=total_applicants,
        total_reach=total_reach,
        avg_engagement_rate=avg_engagement_rate
    )


# End of Campaign API
