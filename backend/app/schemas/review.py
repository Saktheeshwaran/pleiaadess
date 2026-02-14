"""
Pydantic schemas for reviews and ratings
"""
from pydantic import BaseModel, ConfigDict, Field, validator
from typing import Optional
from datetime import datetime


# ==================== Review Schemas ====================

class ReviewBase(BaseModel):
    rating: float = Field(..., ge=1.0, le=5.0, description="Overall rating (1-5)")
    title: Optional[str] = Field(None, max_length=200)
    comment: Optional[str] = None
    
    # Optional category ratings
    communication_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    professionalism_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    content_quality_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    timeliness_rating: Optional[float] = Field(None, ge=1.0, le=5.0)


class ReviewCreate(ReviewBase):
    """Schema for creating a new review"""
    influencer_id: int
    
    @validator('rating', 'communication_rating', 'professionalism_rating', 
               'content_quality_rating', 'timeliness_rating')
    def round_rating(cls, v):
        """Round ratings to 0.5 increments (e.g., 3.5, 4.0, 4.5)"""
        if v is not None:
            return round(v * 2) / 2
        return v


class ReviewUpdate(BaseModel):
    """Schema for updating a review"""
    rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    title: Optional[str] = Field(None, max_length=200)
    comment: Optional[str] = None
    communication_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    professionalism_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    content_quality_rating: Optional[float] = Field(None, ge=1.0, le=5.0)
    timeliness_rating: Optional[float] = Field(None, ge=1.0, le=5.0)


class ReviewResponse(ReviewBase):
    """Schema for review response"""
    id: int
    reviewer_id: int
    influencer_id: int
    is_verified: bool
    is_flagged: bool
    is_approved: bool
    response: Optional[str]
    response_at: Optional[datetime]
    helpful_count: int
    created_at: datetime
    updated_at: Optional[datetime]
    
    # Include reviewer info
    reviewer_name: Optional[str] = None
    reviewer_role: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)


class ReviewResponseCreate(BaseModel):
    """Schema for influencer responding to review"""
    response: str = Field(..., min_length=10, max_length=1000)


# ==================== Rating Summary ====================

class RatingSummary(BaseModel):
    """Aggregated rating statistics for an influencer"""
    influencer_id: int
    total_reviews: int
    average_rating: float
    
    # Rating distribution
    five_star_count: int
    four_star_count: int
    three_star_count: int
    two_star_count: int
    one_star_count: int
    
    # Category averages
    avg_communication: Optional[float] = None
    avg_professionalism: Optional[float] = None
    avg_content_quality: Optional[float] = None
    avg_timeliness: Optional[float] = None
    
    # Percentages
    five_star_percent: float
    four_star_percent: float
    three_star_percent: float
    two_star_percent: float
    one_star_percent: float


# ==================== Review List Response ====================

class ReviewListResponse(BaseModel):
    """Paginated review list with metadata"""
    reviews: list[ReviewResponse]
    total: int
    page: int
    page_size: int
    has_more: bool
    rating_summary: Optional[RatingSummary] = None
