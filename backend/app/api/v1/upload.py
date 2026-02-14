"""
File upload endpoints for profile images and other user content
"""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.v1.auth import get_current_active_user
from app.core.storage import file_storage, ALLOWED_IMAGE_TYPES
from app.models.user import User, InfluencerProfile

router = APIRouter()


@router.post("/profile-image", status_code=status.HTTP_200_OK)
async def upload_profile_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Upload a profile image for the current user
    
    - Validates image file type (JPEG, PNG, WebP)
    - Stores file in uploads/profiles directory
    - Updates InfluencerProfile.profile_image field
    - Returns the uploaded image URL
    """
    try:
        # Upload file using the storage service
        file_url, file_name, file_size = await file_storage.upload_file(
            file=file,
            category="profiles",
            user_id=current_user.id,
            allowed_types=ALLOWED_IMAGE_TYPES
        )
        
        # Update user's profile image
        # Check if user has an influencer profile
        influencer_profile = db.query(InfluencerProfile).filter(
            InfluencerProfile.user_id == current_user.id
        ).first()
        
        if influencer_profile:
            # Delete old profile image if it exists
            if influencer_profile.profile_image:
                try:
                    await file_storage.delete_file(influencer_profile.profile_image)
                except Exception as e:
                    print(f"Warning: Failed to delete old profile image: {e}")
            
            # Update with new image URL
            influencer_profile.profile_image = file_url
            db.commit()
            db.refresh(influencer_profile)
        else:
            # Create influencer profile if it doesn't exist (for influencer users)
            if current_user.role == "influencer":
                influencer_profile = InfluencerProfile(
                    user_id=current_user.id,
                    profile_image=file_url
                )
                db.add(influencer_profile)
                db.commit()
                db.refresh(influencer_profile)
        
        return {
            "success": True,
            "message": "Profile image uploaded successfully",
            "url": file_url,
            "file_name": file_name,
            "file_size": file_size
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error uploading profile image: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to upload profile image: {str(e)}"
        )


@router.delete("/profile-image", status_code=status.HTTP_204_NO_CONTENT)
async def delete_profile_image(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Delete the current user's profile image
    """
    try:
        # Get user's influencer profile
        influencer_profile = db.query(InfluencerProfile).filter(
            InfluencerProfile.user_id == current_user.id
        ).first()
        
        if not influencer_profile or not influencer_profile.profile_image:
            raise HTTPException(
                status_code=404,
                detail="No profile image found"
            )
        
        # Delete file from storage
        await file_storage.delete_file(influencer_profile.profile_image)
        
        # Clear profile image field
        influencer_profile.profile_image = None
        db.commit()
        
        return None
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting profile image: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete profile image: {str(e)}"
        )
