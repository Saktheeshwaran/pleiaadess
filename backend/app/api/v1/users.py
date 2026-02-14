from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.user import User
from app.schemas.user import UserResponse, UserUpdate, LanguagePreference
from app.api.v1.auth import get_current_active_user

router = APIRouter(tags=["Users"])


@router.get("/", response_model=List[UserResponse])
async def list_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    List all users (should be admin-only in production)
    """
    users = db.query(User).offset(skip).limit(limit).all()
    return users


@router.get("/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get a specific user by ID
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return user


@router.put("/me", response_model=UserResponse)
async def update_current_user(
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Update current user's profile
    """
    if user_update.full_name is not None:
        current_user.full_name = user_update.full_name

    if user_update.phone is not None:
        current_user.phone = user_update.phone

    if user_update.preferred_language is not None:
        current_user.preferred_language = user_update.preferred_language

    if user_update.theme is not None:
        current_user.theme = user_update.theme

    db.commit()
    db.refresh(current_user)

    return current_user


@router.post("/me/language")
async def update_language_preference(
    lang_pref: LanguagePreference,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Update user's preferred language
    """
    current_user.preferred_language = lang_pref.language
    db.commit()
    db.refresh(current_user)

    return {
        "message": "Language preference updated successfully",
        "language": lang_pref.language
    }


@router.delete("/me")
async def delete_current_user(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Soft delete current user (deactivate account)
    """
    current_user.is_active = False
    db.commit()

    return {
        "message": "Account deactivated successfully. Please login again to reactivate."
    }
