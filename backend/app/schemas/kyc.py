from pydantic import BaseModel, ConfigDict, Field, validator
from typing import Optional
from datetime import datetime
from app.models.kyc import DocumentType, KYCStatus, SocialPlatform


# ==================== KYC Document Schemas ====================

class KYCDocumentBase(BaseModel):
    document_type: DocumentType
    document_number: Optional[str] = None


class KYCDocumentCreate(KYCDocumentBase):
    """Schema for creating a new KYC document (file upload)"""
    pass


class KYCDocumentUpdate(BaseModel):
    """Schema for updating KYC document status (admin use)"""
    status: KYCStatus
    rejection_reason: Optional[str] = None


class KYCDocumentResponse(KYCDocumentBase):
    """Schema for KYC document response"""
    id: int
    user_id: int
    file_url: str
    file_name: Optional[str]
    file_size: Optional[int]
    status: KYCStatus
    rejection_reason: Optional[str]
    verified_at: Optional[datetime]
    verified_by: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Social Account Schemas ====================

class SocialAccountBase(BaseModel):
    platform: SocialPlatform
    handle: str = Field(..., description="Social media handle (e.g., @username)")
    profile_url: Optional[str] = None
    profile_picture: Optional[str] = None


class SocialAccountCreate(SocialAccountBase):
    """Schema for linking a new social account"""
    followers: Optional[int] = 0
    engagement_rate: Optional[float] = 0.0
    
    @validator('handle')
    def validate_handle(cls, v):
        """Ensure handle starts with @ or add it"""
        # Strip any existing @ symbols first to avoid double @@
        v = v.lstrip('@')
        # Add single @ prefix
        return f'@{v}'


class SocialAccountUpdate(BaseModel):
    """Schema for updating social account metrics"""
    handle: Optional[str] = None
    profile_url: Optional[str] = None
    followers: Optional[int] = None
    engagement_rate: Optional[float] = None
    is_verified: Optional[bool] = None
    is_linked: Optional[bool] = None


class SocialAccountResponse(SocialAccountBase):
    """Schema for social account response"""
    id: int
    user_id: int
    followers: int
    engagement_rate: float
    is_verified: bool
    is_linked: bool
    created_at: datetime
    updated_at: Optional[datetime]
    last_synced_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Profile Completeness ====================

class ProfileCompletenessScore(BaseModel):
    """Schema for profile completeness scoring"""
    total_score: int = Field(..., ge=0, le=100, description="Overall completeness score (0-100)")
    basic_info_score: int = Field(..., ge=0, le=25)
    kyc_score: int = Field(..., ge=0, le=25)
    social_accounts_score: int = Field(..., ge=0, le=25)
    profile_details_score: int = Field(..., ge=0, le=25)
    
    missing_fields: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    

class KYCStatusSummary(BaseModel):
    """Summary of all KYC documents for a user"""
    user_id: int
    total_documents: int
    pending: int
    verified: int
    rejected: int
    under_review: int
    is_fully_verified: bool
    documents: list[KYCDocumentResponse]
    
    model_config = ConfigDict(from_attributes=True)
