from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.user import User, UserRole, AdvertiserProfile
from app.api.v1.auth import get_current_active_user

router = APIRouter()


@router.post("/profile")
async def create_advertiser_profile(
    profile_data: dict,  # Replace with proper schema later
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Create or update advertiser profile
    """
    if current_user.role != UserRole.ADVERTISER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can create advertiser profiles"
        )
    
    # Check if profile already exists
    existing_profile = db.query(AdvertiserProfile).filter(
        AdvertiserProfile.user_id == current_user.id
    ).first()
    
    if existing_profile:
        # Update existing profile
        for key, value in profile_data.items():
            if hasattr(existing_profile, key):
                setattr(existing_profile, key, value)
        db.commit()
        db.refresh(existing_profile)
        return existing_profile
    else:
        # Create new profile
        new_profile = AdvertiserProfile(
            user_id=current_user.id,
            **profile_data
        )
        db.add(new_profile)
        db.commit()
        db.refresh(new_profile)
        return new_profile


@router.get("/profile/me")
async def get_my_advertiser_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get current user's advertiser profile
    """
    if current_user.role != UserRole.ADVERTISER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can access advertiser profiles"
        )
    
    profile = db.query(AdvertiserProfile).filter(
        AdvertiserProfile.user_id == current_user.id
    ).first()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Advertiser profile not found"
        )
    
    return profile


@router.get("/{advertiser_id}")
async def get_advertiser_profile(
    advertiser_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get a specific advertiser's profile by user ID
    """
    profile = db.query(AdvertiserProfile).filter(
        AdvertiserProfile.user_id == advertiser_id
    ).first()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Advertiser profile not found"
        )
    
    return profile
