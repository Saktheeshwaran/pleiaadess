"""
Profile Sync Service

Automatically syncs social account data to influencer profiles.
When an influencer links a social account, this service updates their
InfluencerProfile so the data appears in search results.
"""
from sqlalchemy.orm import Session
from app.models.user import User, UserRole, InfluencerProfile
from app.models.kyc import SocialPlatform
import logging

logger = logging.getLogger(__name__)


def sync_social_account_to_profile(
    user_id: int,
    platform: SocialPlatform,
    handle: str,
    followers: int,
    engagement_rate: float,
    is_verified: bool,
    db: Session,
    profile_picture: str = None
) -> InfluencerProfile:
    """
    Sync social account data to influencer profile.
    
    Args:
        user_id: User ID
        platform: Social platform (instagram, youtube, tiktok)
        handle: Social media handle
        followers: Follower/subscriber count
        engagement_rate: Engagement rate (0-100)
        is_verified: Whether account is verified
        db: Database session
        
    Returns:
        Updated or created InfluencerProfile
    """
    logger.info(f"🔄 Syncing {platform} account to profile for user {user_id}")
    
    # Get or create profile
    profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == user_id
    ).first()
    
    if not profile:
        # Check if user is an influencer
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            logger.error(f"❌ User {user_id} not found")
            return None
            
        if user.role != UserRole.INFLUENCER:
            logger.warning(f"⚠️ User {user_id} is not an influencer, skipping profile creation")
            return None
        
        # Auto-create profile
        logger.info(f"✨ Auto-creating InfluencerProfile for user {user_id}")
        profile = InfluencerProfile(user_id=user_id)
        db.add(profile)
        db.flush()  # Get the ID without committing
    
    # Update profile picture if provided
    if profile_picture:
        profile.profile_image = profile_picture

    # Update platform-specific fields
    if platform == SocialPlatform.instagram or platform == "instagram":
        profile.instagram_handle = handle
        profile.instagram_followers = followers
        profile.instagram_engagement_rate = engagement_rate
        profile.instagram_verified = is_verified
        logger.info(f"  ✅ Updated Instagram: @{handle} ({followers} followers)")
        
    elif platform == SocialPlatform.youtube or platform == "youtube":
        profile.youtube_handle = handle
        profile.youtube_subscribers = followers
        profile.youtube_engagement_rate = engagement_rate
        profile.youtube_verified = is_verified
        logger.info(f"  ✅ Updated YouTube: @{handle} ({followers} subscribers)")
        
    elif platform == SocialPlatform.tiktok or platform == "tiktok":
        profile.tiktok_handle = handle
        profile.tiktok_followers = followers
        profile.tiktok_engagement_rate = engagement_rate
        profile.tiktok_verified = is_verified
        logger.info(f"  ✅ Updated TikTok: @{handle} ({followers} followers)")
    
    else:
        logger.warning(f"⚠️ Unsupported platform: {platform}")
    
    # Recalculate Total Reach
    profile.total_reach = (profile.instagram_followers or 0) + \
                          (profile.youtube_subscribers or 0) + \
                          (profile.tiktok_followers or 0)

    db.commit()
    db.refresh(profile)
    
    logger.info(f"✅ Profile sync complete for user {user_id}")
    return profile


def clear_social_account_from_profile(
    user_id: int,
    platform: SocialPlatform,
    db: Session
) -> InfluencerProfile:
    """
    Clear social account data from influencer profile.
    
    Called when an influencer unlinks a social account.
    
    Args:
        user_id: User ID
        platform: Social platform to clear
        db: Database session
        
    Returns:
        Updated InfluencerProfile or None
    """
    logger.info(f"🗑️ Clearing {platform} account from profile for user {user_id}")
    
    profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == user_id
    ).first()
    
    if not profile:
        logger.warning(f"⚠️ No profile found for user {user_id}")
        return None
    
    # Clear platform-specific fields
    if platform == SocialPlatform.instagram or platform == "instagram":
        profile.instagram_handle = None
        profile.instagram_followers = 0
        profile.instagram_engagement_rate = 0.0
        profile.instagram_verified = False
        logger.info(f"  ✅ Cleared Instagram data")
        
    elif platform == SocialPlatform.youtube or platform == "youtube":
        profile.youtube_handle = None
        profile.youtube_subscribers = 0
        profile.youtube_engagement_rate = 0.0
        profile.youtube_verified = False
        logger.info(f"  ✅ Cleared YouTube data")
        
    elif platform == SocialPlatform.tiktok or platform == "tiktok":
        profile.tiktok_handle = None
        profile.tiktok_followers = 0
        profile.tiktok_engagement_rate = 0.0
        profile.tiktok_verified = False
        logger.info(f"  ✅ Cleared TikTok data")
    
    # Recalculate Total Reach
    profile.total_reach = (profile.instagram_followers or 0) + \
                          (profile.youtube_subscribers or 0) + \
                          (profile.tiktok_followers or 0)

    db.commit()
    db.refresh(profile)
    
    logger.info(f"✅ Profile clear complete for user {user_id}")
    return profile
