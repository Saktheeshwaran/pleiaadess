from pydantic import BaseModel, EmailStr, Field, field_validator, ConfigDict
from typing import Optional
from datetime import datetime
from app.models.user import UserRole, VerificationStatus


# Base User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    role: UserRole
    preferred_language: str = "en"


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if not any(char.isdigit() for char in v):
            raise ValueError('Password must contain at least one digit')
        if not any(char.isupper() for char in v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not any(char.islower() for char in v):
            raise ValueError('Password must contain at least one lowercase letter')
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    preferred_language: Optional[str] = None
    theme: Optional[str] = None


class UserInDB(UserBase):
    id: int
    is_active: bool
    is_verified: bool
    verification_status: VerificationStatus
    theme: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    last_login: Optional[datetime] = None
    
    model_config = ConfigDict(from_attributes=True)


class UserResponse(UserInDB):
    """User response without sensitive information"""
    pass


# Authentication Schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None


# Email Verification
class EmailVerificationRequest(BaseModel):
    email: EmailStr


class EmailVerificationConfirm(BaseModel):
    email: EmailStr
    code: str


# Password Reset
class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordReset(BaseModel):
    email: EmailStr
    code: str
    new_password: str = Field(..., min_length=8)


# 2FA Schemas
class TwoFactorSetup(BaseModel):
    """Response when setting up 2FA"""
    secret: str
    qr_code_url: str


class TwoFactorVerify(BaseModel):
    """Request to verify 2FA code"""
    code: str = Field(..., min_length=6, max_length=6)


class TwoFactorEnable(BaseModel):
    """Request to enable 2FA"""
    code: str = Field(..., min_length=6, max_length=6)


# Language Preference
class LanguagePreference(BaseModel):
    language: str = Field(..., description="Language code (e.g., 'en', 'hi', 'ta')")
