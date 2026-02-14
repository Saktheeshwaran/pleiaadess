"""
Pydantic schemas for campaigns
"""
from pydantic import BaseModel, ConfigDict, Field, validator
from typing import Optional, List, Any
from datetime import datetime, date
from app.models.campaign import (
    CampaignStatus,
    InfluencerCampaignStatus,
    PostingProofStatus
)


# ==================== Influencer Campaign Schemas ====================

class InfluencerCampaignApply(BaseModel):
    """Schema for influencer applying to campaign"""
    application_message: str = Field(..., min_length=10, max_length=1000)
    proposed_content: Optional[str] = Field(None, max_length=500)
    proposed_price: Optional[float] = Field(None, gt=0)


class InfluencerCampaignUpdate(BaseModel):
    """Schema for updating influencer campaign participation"""
    status: Optional[InfluencerCampaignStatus] = None
    agreed_price: Optional[float] = Field(None, gt=0)
    rejection_reason: Optional[str] = None


class InfluencerCampaignResponse(BaseModel):
    """Schema for influencer campaign response"""
    id: int
    campaign_id: int
    influencer_id: int
    status: str
    application_message: Optional[str]
    proposed_content: Optional[str]
    agreed_price: Optional[float]
    accepted_at: Optional[datetime]
    rejected_at: Optional[datetime]
    rejection_reason: Optional[str]
    submitted_at: Optional[datetime]
    completed_at: Optional[datetime]
    created_at: datetime
    updated_at: Optional[datetime]
    
    # Content Upload Timeline
    content_upload_start: Optional[datetime] = None
    content_upload_end: Optional[datetime] = None
    
    # Payment/Escrow Status
    payment_status: Optional[str] = "pending"
    payment_amount: Optional[float] = None
    payment_at: Optional[datetime] = None
    payment_released_at: Optional[datetime] = None
    
    # Include campaign and influencer info for context
    campaign_title: Optional[str] = None
    campaign_description: Optional[str] = None
    campaign_budget: Optional[float] = None
    campaign_category: Optional[str] = None
    influencer_name: Optional[str] = None
    influencer_email: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Campaign Schemas ====================

class CampaignBase(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=20)
    category: Optional[str] = None
    required_deliverables: Optional[Any] = None
    target_audience: Optional[Any] = None
    target_platforms: Optional[Any] = None
    brand_assets: Optional[Any] = None
    budget: float = Field(..., gt=0)
    platform_fee: Optional[float] = 0.0
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class CampaignCreate(CampaignBase):
    """Schema for creating a new campaign"""
    pass


class CampaignUpdate(BaseModel):
    """Schema for updating a campaign"""
    title: Optional[str] = Field(None, min_length=5, max_length=200)
    description: Optional[str] = Field(None, min_length=20)
    category: Optional[str] = None
    required_deliverables: Optional[dict] = None
    target_audience: Optional[dict] = None
    target_platforms: Optional[List[str]] = None
    brand_assets: Optional[dict] = None
    budget: Optional[float] = Field(None, gt=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None


class CampaignResponse(CampaignBase):
    """Schema for campaign response"""
    id: int
    advertiser_id: int
    status: str
    created_at: datetime
    updated_at: Optional[datetime]
    published_at: Optional[datetime] = None
    
    # Additional computed fields
    total_applications: Optional[int] = 0
    selected_influencers: Optional[int] = 0
    
    # Influencer-specific details (only for influencers part of the campaign)
    influencer_assignment: Optional[InfluencerCampaignResponse] = None
    
    # Advertiser/Admin view: List of all participating influencers
    participants: Optional[List[InfluencerCampaignResponse]] = None
    
    model_config = ConfigDict(from_attributes=True)


class CampaignListResponse(BaseModel):
    """Paginated campaign list"""
    campaigns: List[CampaignResponse]
    total: int
    page: int
    page_size: int
    has_more: bool


# ==================== Campaign Content Schemas ====================

class CampaignContentCreate(BaseModel):
    """Schema for adding content to campaign"""
    content_type: str = Field(..., pattern="^(image|video|text|link)$")
    caption: Optional[str] = None
    hashtags: Optional[str] = None
    is_primary: bool = False


class CampaignContentResponse(BaseModel):
    """Schema for campaign content response"""
    id: int
    campaign_id: int
    content_type: str
    file_url: Optional[str]
    file_name: Optional[str]
    caption: Optional[str]
    hashtags: Optional[str]
    is_primary: bool
    order: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Posting Proof Schemas ====================

class PostingProofCreate(BaseModel):
    """Schema for submitting posting proof"""
    platform: str = Field(..., min_length=2, max_length=50)
    post_url: str = Field(..., min_length=10)
    caption: Optional[str] = None
    posted_at: Optional[datetime] = None
    
    # Optional metrics (if available)
    views: Optional[int] = Field(default=0, ge=0)
    likes: Optional[int] = Field(default=0, ge=0)
    comments: Optional[int] = Field(default=0, ge=0)
    shares: Optional[int] = Field(default=0, ge=0)


class PostingProofUpdate(BaseModel):
    """Schema for updating posting proof"""
    status: Optional[PostingProofStatus] = None
    rejection_reason: Optional[str] = None
    views: Optional[int] = Field(None, ge=0)
    likes: Optional[int] = Field(None, ge=0)
    comments: Optional[int] = Field(None, ge=0)
    shares: Optional[int] = Field(None, ge=0)


class PostingProofResponse(BaseModel):
    """Schema for posting proof response"""
    id: int
    influencer_campaign_id: int
    platform: str
    post_url: str
    screenshot_url: Optional[str]
    caption: Optional[str]
    posted_at: Optional[datetime]
    status: str
    verified_at: Optional[datetime]
    verified_by: Optional[int]
    rejection_reason: Optional[str]
    views: int
    likes: int
    comments: int
    shares: int
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Campaign Analytics Schemas ====================

class CampaignAnalyticsResponse(BaseModel):
    """Schema for campaign analytics"""
    campaign_id: int
    total_reach: int
    total_impressions: int
    total_engagement: int
    total_likes: int
    total_comments: int
    total_shares: int
    total_views: int
    engagement_rate: float
    ctr: float
    roi: float
    total_applicants: int
    accepted_influencers: int
    completed_influencers: int
    last_updated: datetime
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Campaign Dashboard Schemas ====================

class CampaignDashboardStats(BaseModel):
    """Advertiser campaign dashboard statistics"""
    total_campaigns: int
    active_campaigns: int
    completed_campaigns: int
    total_spent: float
    total_applicants: int
    total_reach: int
    avg_engagement_rate: float


class InfluencerDashboardStats(BaseModel):
    """Influencer campaign dashboard statistics"""
    total_applications: int
    accepted_campaigns: int
    completed_campaigns: int
    total_earned: float
    total_posts: int
    avg_engagement_rate: float
    total_reach: int
