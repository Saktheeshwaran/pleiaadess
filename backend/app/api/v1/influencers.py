from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.models.user import User, UserRole, InfluencerProfile
from app.api.v1.auth import get_current_active_user
from app.services.pricing import calculate_suggested_prices, get_price_breakdown
from app.services.social_media_fetcher import SocialMediaFetcher
from app.services.ai_recommendations import (
    get_ai_recommendations, 
    get_industries, 
    get_budget_options, 
    get_audience_options
)

router = APIRouter()



# TODO: Create comprehensive influencer schemas
# For now using basic dictionaries


@router.post("/profile")
async def create_influencer_profile(
    profile_data: dict,  # Replace with proper schema
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Create or update influencer profile
    """
    if current_user.role != UserRole.INFLUENCER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can create influencer profiles"
        )
    
    # Auto-fetch social data if handles are provided but stats are missing
    platforms_map = {
        'instagram': {'handle': 'instagram_handle', 'followers': 'instagram_followers', 'engagement': 'instagram_engagement_rate', 'verified': 'instagram_verified'},
        'youtube': {'handle': 'youtube_handle', 'followers': 'youtube_subscribers', 'engagement': 'youtube_engagement_rate', 'verified': 'youtube_verified'},
        'tiktok': {'handle': 'tiktok_handle', 'followers': 'tiktok_followers', 'engagement': 'tiktok_engagement_rate', 'verified': 'tiktok_verified'},
    }

    for platform, fields in platforms_map.items():
        handle = profile_data.get(fields['handle'])
        followers = profile_data.get(fields['followers'])
        
        # If handle exists but followers is 0/None/empty, fetch it
        if handle and (not followers or int(followers) == 0):
            print(f"Auto-fetching {platform} stats for {handle} during profile creation...")
            try:
                # Construct URL or just pass handle
                if platform == 'instagram':
                    url_to_fetch = f"https://instagram.com/{handle}"
                elif platform == 'youtube':
                    url_to_fetch = f"https://youtube.com/{handle}"
                elif platform == 'tiktok':
                    url_to_fetch = f"https://tiktok.com/@{handle}"
                else:
                    url_to_fetch = handle

                fetched_profile = await SocialMediaFetcher.fetch_profile(url_to_fetch, platform)
                
                if fetched_profile.success:
                    print(f"✅ Auto-fetch success: {fetched_profile.followers} followers")
                    profile_data[fields['followers']] = fetched_profile.followers
                    profile_data[fields['engagement']] = fetched_profile.engagement_rate
                    profile_data[fields['verified']] = fetched_profile.is_verified
                    # Also update profile image if missing
                    if not profile_data.get('profile_image') and fetched_profile.profile_image:
                        profile_data['profile_image'] = fetched_profile.profile_image
            except Exception as e:
                print(f"⚠️ Auto-fetch failed for {platform}: {e}")

    # Check if profile already exists
    existing_profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == current_user.id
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
        new_profile = InfluencerProfile(
            user_id=current_user.id,
            **profile_data
        )
        db.add(new_profile)
        db.commit()
        db.refresh(new_profile)
        return new_profile


@router.get("/profile/me")
async def get_my_influencer_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get current user's influencer profile
    """
    if current_user.role != UserRole.INFLUENCER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can access influencer profiles"
        )
    
    profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == current_user.id
    ).first()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer profile not found"
        )
    
    return profile


@router.get("/profile/me/suggested-prices")
async def get_my_suggested_prices(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get suggested prices for the current influencer based on their metrics.
    This helps influencers understand what they should charge.
    """
    if current_user.role != UserRole.INFLUENCER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can access suggested prices"
        )
    
    profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == current_user.id
    ).first()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Please create your profile first"
        )
    
    # Get price breakdown with explanation - including engagement rates
    breakdown = get_price_breakdown(
        instagram_followers=profile.instagram_followers or 0,
        instagram_engagement=profile.instagram_engagement_rate or 0,
        instagram_verified=profile.instagram_verified or False,
        youtube_subscribers=profile.youtube_subscribers or 0,
        youtube_engagement=profile.youtube_engagement_rate or 0,
        youtube_verified=profile.youtube_verified or False,
        tiktok_followers=profile.tiktok_followers or 0,
        tiktok_engagement=profile.tiktok_engagement_rate or 0,
        tiktok_verified=profile.tiktok_verified or False,
        specialization=profile.specialization or "",
        niches=profile.niches or [],
        completed_campaigns=profile.total_campaigns_completed or 0,
        average_rating=profile.average_rating or 0,
        has_verification_badge=profile.has_verification_badge or False,
    )
    
    # Add current custom prices for comparison
    breakdown["current_prices"] = {
        "instagram_post": profile.price_per_post_instagram or 0,
        "youtube_video": profile.price_per_video_youtube or 0,
        "tiktok_video": profile.price_per_video_tiktok or 0,
    }
    
    return breakdown


@router.get("/search")
async def search_influencers(
    specialization: Optional[str] = None,
    city: Optional[str] = None,
    min_followers: Optional[int] = None,
    max_price: Optional[float] = None,
    min_engagement: Optional[float] = Query(None, ge=0),
    verified_only: bool = False,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """
    Search for influencers with various filters
    """
    query = db.query(InfluencerProfile)
    
    # Filter by specialization
    if specialization:
        query = query.filter(InfluencerProfile.specialization == specialization)
    
    # Filter by city
    if city:
        query = query.filter(InfluencerProfile.city == city)
    
    # Filter by followers - ONLY if min_followers is specified and > 0
    # This allows influencers without linked accounts (0 followers) to appear in search
    if min_followers and min_followers > 0:
        query = query.filter(
            or_(
                InfluencerProfile.instagram_followers >= min_followers,
                InfluencerProfile.youtube_subscribers >= min_followers,
                InfluencerProfile.tiktok_followers >= min_followers
            )
        )
    
    
    # Filter by engagement rate
    if min_engagement:
        query = query.filter(
            or_(
                InfluencerProfile.instagram_engagement_rate >= min_engagement,
                InfluencerProfile.youtube_engagement_rate >= min_engagement,
                InfluencerProfile.tiktok_engagement_rate >= min_engagement
            )
        )
    
    if verified_only:
        query = query.filter(InfluencerProfile.has_verification_badge == True)
    
    influencers = query.offset(skip).limit(limit).all()
    
    # Build response with calculated prices
    results = []
    for profile in influencers:
        # Get the user to fetch the name
        user = db.query(User).filter(User.id == profile.user_id).first()
        
        # Calculate suggested prices based on metrics
        suggested_prices = calculate_suggested_prices(
            instagram_followers=profile.instagram_followers or 0,
            youtube_subscribers=profile.youtube_subscribers or 0,
            tiktok_followers=profile.tiktok_followers or 0,
            instagram_verified=profile.instagram_verified or False,
            youtube_verified=profile.youtube_verified or False,
            tiktok_verified=profile.tiktok_verified or False,
            specialization=profile.specialization or "",
            niches=profile.niches or [],
            completed_campaigns=profile.total_campaigns_completed or 0,
            average_rating=profile.average_rating or 0,
            has_verification_badge=profile.has_verification_badge or False,
        )
        
        # Use custom price if set, otherwise use suggested price
        instagram_price = profile.price_per_post_instagram if profile.price_per_post_instagram else suggested_prices.get("instagram_post", 0)
        youtube_price = profile.price_per_video_youtube if profile.price_per_video_youtube else suggested_prices.get("youtube_video", 0)
        tiktok_price = profile.price_per_video_tiktok if profile.price_per_video_tiktok else suggested_prices.get("tiktok_video", 0)
        
        # Filter by max_price if specified
        if max_price:
            min_price = min(p for p in [instagram_price, youtube_price, tiktok_price] if p > 0) if any([instagram_price, youtube_price, tiktok_price]) else 0
            if min_price > max_price:
                continue
        
        results.append({
            "id": profile.id,
            "user_id": profile.user_id,
            # User info - including name!
            "full_name": user.full_name if user else f"Creator {profile.id}",
            "email": user.email if user else None,
            "bio": profile.bio,
            "specialization": profile.specialization,
            "niches": profile.niches or [],
            "portfolio_url": profile.portfolio_url,
            # Location
            "city": profile.city,
            "state": profile.state,
            "country": profile.country or "India",
            # Social stats
            "instagram_handle": profile.instagram_handle,
            "instagram_followers": profile.instagram_followers or 0,
            "instagram_engagement_rate": profile.instagram_engagement_rate or 0.0,
            "instagram_verified": profile.instagram_verified or False,
            "youtube_handle": profile.youtube_handle,
            "youtube_subscribers": profile.youtube_subscribers or 0,
            "youtube_engagement_rate": profile.youtube_engagement_rate or 0.0,
            "youtube_verified": profile.youtube_verified or False,
            "tiktok_handle": profile.tiktok_handle,
            "tiktok_followers": profile.tiktok_followers or 0,
            "tiktok_engagement_rate": profile.tiktok_engagement_rate or 0.0,
            "tiktok_verified": profile.tiktok_verified or False,
            # Audience Demographics
            "audience_gender": {
                "male": profile.audience_gender_male or 50.0,
                "female": profile.audience_gender_female or 50.0
            },
            "audience_age": {
                "18-24": profile.audience_age_18_24 or 40.0,
                "25-34": profile.audience_age_25_34 or 30.0,
                "35+": profile.audience_age_35_plus or 30.0
            },
            # Calculated prices (custom or suggested)
            "price_per_post_instagram": instagram_price,
            "price_per_video_youtube": youtube_price,
            "price_per_video_tiktok": tiktok_price,
            # Suggested prices for reference
            "suggested_prices": suggested_prices,
            "is_custom_pricing": bool(profile.price_per_post_instagram or profile.price_per_video_youtube or profile.price_per_video_tiktok),
            # Stats
            "average_rating": profile.average_rating or 0,
            "total_campaigns_completed": profile.total_campaigns_completed or 0,
            "has_verification_badge": profile.has_verification_badge or False,
        })
    
    return results


@router.get("/explore")
async def explore_influencers(
    platform: Optional[str] = Query(None, description="Filter by platform: instagram, youtube, tiktok, or 'all'"),
    niche: Optional[str] = Query(None, description="Filter by niche/category"),
    min_followers: Optional[int] = Query(None, ge=0),
    max_followers: Optional[int] = Query(None, ge=0),
    min_engagement: Optional[float] = Query(None, ge=0, le=100),
    max_engagement: Optional[float] = Query(None, ge=0, le=100),
    min_price: Optional[int] = Query(None, ge=0),
    max_price: Optional[int] = Query(None, ge=0),
    location: Optional[str] = Query(None, description="Filter by city or state"),
    verified_only: bool = Query(False, description="Show only verified influencers"),
    sort_by: str = Query("followers", description="Sort by: followers, engagement, price, recent"),
    page: int = Query(1, ge=1),
    limit: int = Query(24, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Explore influencers with rich filtering and sorting options.
    Designed for the Explore page UI with card-based layout.
    """
    query = db.query(InfluencerProfile)
    
    # Platform filtering
    if platform and platform != "all":
        platform = platform.lower()
        if platform == "instagram":
            query = query.filter(InfluencerProfile.instagram_handle.isnot(None))
        elif platform == "youtube":
            query = query.filter(InfluencerProfile.youtube_handle.isnot(None))
        elif platform == "tiktok":
            query = query.filter(InfluencerProfile.tiktok_handle.isnot(None))
    
    # Niche filtering (check if niche is in the niches array)
    if niche:
        from sqlalchemy.dialects.postgresql import ARRAY
        from sqlalchemy import cast, String
        # For PostgreSQL: use array contains
        # For SQLite: convert to string and use LIKE
        try:
            query = query.filter(InfluencerProfile.niches.contains([niche]))
        except:
            # Fallback for SQLite
            query = query.filter(
                cast(InfluencerProfile.niches, String).like(f'%{niche}%')
            )
    
    # Follower range filtering
    if min_followers is not None or max_followers is not None:
        # Calculate total followers for each profile
        from sqlalchemy import case, func
        total_followers = (
            func.coalesce(InfluencerProfile.instagram_followers, 0) +
            func.coalesce(InfluencerProfile.youtube_subscribers, 0) +
            func.coalesce(InfluencerProfile.tiktok_followers, 0)
        )
        
        if min_followers is not None:
            query = query.filter(total_followers >= min_followers)
        if max_followers is not None:
            query = query.filter(total_followers <= max_followers)
    
    # Engagement rate filtering
    if min_engagement is not None or max_engagement is not None:
        # Filter by best engagement rate across platforms
        from sqlalchemy import func, case
        
        best_engagement = func.greatest(
            func.coalesce(InfluencerProfile.instagram_engagement_rate, 0),
            func.coalesce(InfluencerProfile.youtube_engagement_rate, 0),
            func.coalesce(InfluencerProfile.tiktok_engagement_rate, 0)
        )
        
        if min_engagement is not None:
            query = query.filter(best_engagement >= min_engagement)
        if max_engagement is not None:
            query = query.filter(best_engagement <= max_engagement)
    
    # Location filtering
    if location:
        query = query.filter(
            or_(
                InfluencerProfile.city.ilike(f'%{location}%'),
                InfluencerProfile.state.ilike(f'%{location}%')
            )
        )
    
    # Verified filtering
    if verified_only:
        query = query.filter(InfluencerProfile.has_verification_badge == True)
    
    # Get all matching profiles before pagination for price filtering
    all_profiles = query.all()
    
    # Price filtering (needs to be done after fetching due to calculated prices)
    filtered_profiles = []
    for profile in all_profiles:
        # Calculate suggested prices
        suggested_prices = calculate_suggested_prices(
            instagram_followers=profile.instagram_followers or 0,
            youtube_subscribers=profile.youtube_subscribers or 0,
            tiktok_followers=profile.tiktok_followers or 0,
            instagram_verified=profile.instagram_verified or False,
            youtube_verified=profile.youtube_verified or False,
            tiktok_verified=profile.tiktok_verified or False,
            specialization=profile.specialization or "",
            niches=profile.niches or [],
            completed_campaigns=profile.total_campaigns_completed or 0,
            average_rating=profile.average_rating or 0,
            has_verification_badge=profile.has_verification_badge or False,
        )
        
        # Get actual prices (custom or suggested)
        instagram_price = profile.price_per_post_instagram or suggested_prices.get("instagram_post", 0)
        youtube_price = profile.price_per_video_youtube or suggested_prices.get("youtube_video", 0)
        tiktok_price = profile.price_per_video_tiktok or suggested_prices.get("tiktok_video", 0)
        
        # Get minimum price across platforms
        prices = [p for p in [instagram_price, youtube_price, tiktok_price] if p > 0]
        min_profile_price = min(prices) if prices else 0
        
        # Apply price filter
        if min_price is not None and min_profile_price < min_price:
            continue
        if max_price is not None and min_profile_price > max_price:
            continue
        
        # Store calculated data with profile
        profile._calculated_prices = {
            "instagram": instagram_price,
            "youtube": youtube_price,
            "tiktok": tiktok_price,
            "min": min_profile_price
        }
        profile._suggested_prices = suggested_prices
        
        filtered_profiles.append(profile)
    
    # Sorting
    if sort_by == "followers":
        filtered_profiles.sort(
            key=lambda p: (
                (p.instagram_followers or 0) +
                (p.youtube_subscribers or 0) +
                (p.tiktok_followers or 0)
            ),
            reverse=True
        )
    elif sort_by == "engagement":
        filtered_profiles.sort(
            key=lambda p: max(
                p.instagram_engagement_rate or 0,
                p.youtube_engagement_rate or 0,
                p.tiktok_engagement_rate or 0
            ),
            reverse=True
        )
    elif sort_by == "price":
        filtered_profiles.sort(
            key=lambda p: p._calculated_prices["min"],
            reverse=False  # Lowest price first
        )
    elif sort_by == "recent":
        filtered_profiles.sort(
            key=lambda p: p.created_at,
            reverse=True
        )
    
    # Pagination
    total_count = len(filtered_profiles)
    start_idx = (page - 1) * limit
    end_idx = start_idx + limit
    paginated_profiles = filtered_profiles[start_idx:end_idx]
    
    # Build response
    results = []
    for profile in paginated_profiles:
        # Get user info
        user = db.query(User).filter(User.id == profile.user_id).first()
        
        # Calculate total followers
        total_followers = (
            (profile.instagram_followers or 0) +
            (profile.youtube_subscribers or 0) +
            (profile.tiktok_followers or 0)
        )
        
        # Get best engagement rate
        best_engagement = max(
            profile.instagram_engagement_rate or 0,
            profile.youtube_engagement_rate or 0,
            profile.tiktok_engagement_rate or 0
        )
        
        # Build platforms array
        platforms = []
        if profile.instagram_handle:
            platforms.append({
                "name": "instagram",
                "handle": profile.instagram_handle,
                "followers": profile.instagram_followers or 0,
                "engagement_rate": profile.instagram_engagement_rate or 0.0,
                "verified": profile.instagram_verified or False
            })
        if profile.youtube_handle:
            platforms.append({
                "name": "youtube",
                "handle": profile.youtube_handle,
                "followers": profile.youtube_subscribers or 0,
                "engagement_rate": profile.youtube_engagement_rate or 0.0,
                "verified": profile.youtube_verified or False
            })
        if profile.tiktok_handle:
            platforms.append({
                "name": "tiktok",
                "handle": profile.tiktok_handle,
                "followers": profile.tiktok_followers or 0,
                "engagement_rate": profile.tiktok_engagement_rate or 0.0,
                "verified": profile.tiktok_verified or False
            })
        
        results.append({
            "id": profile.id,
            "user_id": profile.user_id,
            "full_name": user.full_name if user else f"Creator {profile.id}",
            "profile_image": profile.profile_image,  # Profile picture URL
            "bio": profile.bio,
            "specialization": profile.specialization,
            "niches": profile.niches or [],
            "location": f"{profile.city}, {profile.state}" if profile.city and profile.state else (profile.city or profile.state or ""),
            "total_followers": total_followers,
            "best_engagement_rate": best_engagement,
            "platforms": platforms,
            "price_range": {
                "min": profile._calculated_prices["min"],
                "instagram": profile._calculated_prices["instagram"],
                "youtube": profile._calculated_prices["youtube"],
                "tiktok": profile._calculated_prices["tiktok"]
            },
            "average_rating": profile.average_rating or 0,
            "total_campaigns_completed": profile.total_campaigns_completed or 0,
            "has_verification_badge": profile.has_verification_badge or False,
            "member_since": profile.created_at.isoformat() if profile.created_at else None
        })
    
    return {
        "total": total_count,
        "page": page,
        "limit": limit,
        "total_pages": (total_count + limit - 1) // limit,
        "influencers": results
    }


@router.get("/{influencer_id}")
async def get_influencer_profile(
    influencer_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Get a specific influencer's profile by user ID
    Returns complete profile with user details
    """
    profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == influencer_id
    ).first()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer profile not found"
        )
    
    # Get user info
    user = db.query(User).filter(User.id == influencer_id).first()
    
    # Calculate total followers
    total_followers = (
        (profile.instagram_followers or 0) + 
        (profile.youtube_subscribers or 0) + 
        (profile.tiktok_followers or 0)
    )
    
    # Build comprehensive response
    return {
        "id": profile.id,
        "user_id": profile.user_id,
        # User info
        "full_name": user.full_name if user else None,
        "email": user.email if user else None,
        "is_verified": user.is_verified if user else False,
        "profile_image_url": None,  # TODO: Add profile image support
        # Profile details
        "bio": profile.bio,
        "specialization": profile.specialization,
        "niches": profile.niches or [],
        "portfolio_url": profile.portfolio_url,
        # Social media stats
        "instagram_handle": profile.instagram_handle,
        "instagram_followers": profile.instagram_followers or 0,
        "instagram_verified": profile.instagram_verified or False,
        "youtube_handle": profile.youtube_handle,
        "youtube_subscribers": profile.youtube_subscribers or 0,
        "youtube_verified": profile.youtube_verified or False,
        "tiktok_handle": profile.tiktok_handle,
        "tiktok_followers": profile.tiktok_followers or 0,
        "tiktok_verified": profile.tiktok_verified or False,
        "total_followers": total_followers,
        # Pricing
        "price_per_post_instagram": profile.price_per_post_instagram or 0,
        "price_per_video_youtube": profile.price_per_video_youtube or 0,
        "price_per_video_tiktok": profile.price_per_video_tiktok or 0,
        # Ratings & Stats
        "average_rating": profile.average_rating or 0,
        "total_campaigns_completed": profile.total_campaigns_completed or 0,
        "total_earnings": profile.total_earnings or 0,
        # Badges
        "has_verification_badge": profile.has_verification_badge or False,
        "badges": profile.badges or [],
        # Timestamps
        "created_at": profile.created_at,
        "updated_at": profile.updated_at
    }


# Public endpoint (no auth required) for sharing profiles
@router.get("/public/{influencer_id}")
async def get_public_influencer_profile(
    influencer_id: int,
    db: Session = Depends(get_db)
):
    """
    Get a specific influencer's PUBLIC profile by user ID
    This endpoint does not require authentication and is meant for sharing profile links
    """
    profile = db.query(InfluencerProfile).filter(
        InfluencerProfile.user_id == influencer_id
    ).first()
    
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer profile not found"
        )
    
    # Get user info (limited for public view)
    user = db.query(User).filter(User.id == influencer_id).first()
    
    # Calculate total followers
    total_followers = (
        (profile.instagram_followers or 0) + 
        (profile.youtube_subscribers or 0) + 
        (profile.tiktok_followers or 0)
    )
    
    # Build public response (excluding sensitive info like earnings)
    return {
        "id": profile.id,
        "user_id": profile.user_id,
        # User info (public only)
        "full_name": user.full_name if user else "Anonymous",
        "is_verified": user.is_verified if user else False,
        "profile_image": profile.profile_image,  # Profile picture URL
        # Profile details
        "bio": profile.bio,
        "specialization": profile.specialization,
        "niches": profile.niches or [],
        "portfolio_url": profile.portfolio_url,
        # Location
        "city": profile.city,
        "state": profile.state,
        "country": profile.country or "India",
        # Social media stats
        "instagram_handle": profile.instagram_handle,
        "instagram_followers": profile.instagram_followers or 0,
        "instagram_engagement_rate": profile.instagram_engagement_rate or 0.0,
        "instagram_verified": profile.instagram_verified or False,
        "youtube_handle": profile.youtube_handle,
        "youtube_subscribers": profile.youtube_subscribers or 0,
        "youtube_engagement_rate": profile.youtube_engagement_rate or 0.0,
        "youtube_verified": profile.youtube_verified or False,
        "tiktok_handle": profile.tiktok_handle,
        "tiktok_followers": profile.tiktok_followers or 0,
        "tiktok_engagement_rate": profile.tiktok_engagement_rate or 0.0,
        "tiktok_verified": profile.tiktok_verified or False,
        "total_followers": total_followers,
        # Audience Demographics
        "audience_gender": {
            "male": profile.audience_gender_male or 50.0,
            "female": profile.audience_gender_female or 50.0
        },
        "audience_age": {
            "18-24": profile.audience_age_18_24 or 40.0,
            "25-34": profile.audience_age_25_34 or 30.0,
            "35+": profile.audience_age_35_plus or 30.0
        },
        # Pricing (public for collaboration inquiries)
        "price_per_post_instagram": profile.price_per_post_instagram or 0,
        "price_per_video_youtube": profile.price_per_video_youtube or 0,
        "price_per_video_tiktok": profile.price_per_video_tiktok or 0,
        # Ratings (public for trust)
        "average_rating": profile.average_rating or 0,
        "total_campaigns_completed": profile.total_campaigns_completed or 0,
        # Badges
        "has_verification_badge": profile.has_verification_badge or False,
        "badges": profile.badges or [],
        # Timestamps
        "member_since": profile.created_at
    }


@router.get("/{influencer_id}/campaigns")
async def get_influencer_campaigns(
    influencer_id: int,
    db: Session = Depends(get_db)
):
    """
    Get all campaigns that an influencer is assigned/invited to.
    This is a public endpoint to show campaign associations.
    """
    from app.models.campaign import InfluencerCampaign, Campaign
    
    # Get all campaign assignments for this influencer
    assignments = db.query(InfluencerCampaign).filter(
        InfluencerCampaign.influencer_id == influencer_id
    ).all()
    
    results = []
    for assignment in assignments:
        # Get campaign details
        campaign = db.query(Campaign).filter(Campaign.id == assignment.campaign_id).first()
        if campaign:
            results.append({
                "id": assignment.id,
                "campaign_id": campaign.id,
                "campaign_title": campaign.title,
                "campaign_status": campaign.status.value if hasattr(campaign.status, 'value') else campaign.status,
                "status": assignment.status.value if hasattr(assignment.status, 'value') else assignment.status,
                "created_at": assignment.created_at.isoformat() if assignment.created_at else None,
                "accepted_at": assignment.accepted_at.isoformat() if assignment.accepted_at else None,
            })
    
    return results


# ============= AI Recommendation Endpoints =============

class AIRecommendationRequest(BaseModel):
    """Request model for AI recommendations"""
    industry: str
    description: str
    budget_range: Optional[str] = None
    audience_size: Optional[str] = None
    preferred_city: Optional[str] = None


@router.get("/ai/options")
async def get_ai_filter_options():
    """
    Get dropdown options for AI-powered search
    Returns industries, budget ranges, and audience sizes
    """
    return {
        "industries": get_industries(),
        "budget_options": get_budget_options(),
        "audience_options": get_audience_options(),
    }


@router.post("/ai/recommend")
async def get_ai_recommendations_endpoint(
    request: AIRecommendationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    AI-powered influencer recommendations based on brand requirements
    
    Analyzes the brand's industry, campaign description, budget, and preferences
    to find and rank the best matching influencers.
    """
    # Get all influencer profiles
    influencers = db.query(InfluencerProfile).all()
    
    # Convert to dict format for AI processing
    influencer_data = []
    for profile in influencers:
        # Calculate suggested prices
        suggested_prices = calculate_suggested_prices(
            instagram_followers=profile.instagram_followers or 0,
            youtube_subscribers=profile.youtube_subscribers or 0,
            tiktok_followers=profile.tiktok_followers or 0,
            specialization=profile.specialization or "",
            niches=profile.niches or [],
            completed_campaigns=profile.total_campaigns_completed or 0,
            average_rating=profile.average_rating or 0,
        )
        
        influencer_data.append({
            "id": profile.id,
            "user_id": profile.user_id,
            "bio": profile.bio,
            "specialization": profile.specialization,
            "niches": profile.niches or [],
            "city": profile.city,
            "state": profile.state,
            "instagram_handle": profile.instagram_handle,
            "instagram_followers": profile.instagram_followers or 0,
            "instagram_engagement_rate": profile.instagram_engagement_rate or 0.0,
            "instagram_verified": profile.instagram_verified or False,
            "youtube_handle": profile.youtube_handle,
            "youtube_subscribers": profile.youtube_subscribers or 0,
            "youtube_engagement_rate": profile.youtube_engagement_rate or 0.0,
            "youtube_verified": profile.youtube_verified or False,
            "tiktok_handle": profile.tiktok_handle,
            "tiktok_followers": profile.tiktok_followers or 0,
            "tiktok_engagement_rate": profile.tiktok_engagement_rate or 0.0,
            "tiktok_verified": profile.tiktok_verified or False,
            # Audience Demographics
            "audience_gender": {
                "male": profile.audience_gender_male or 50.0,
                "female": profile.audience_gender_female or 50.0
            },
            "audience_age": {
                "18-24": profile.audience_age_18_24 or 40.0,
                "25-34": profile.audience_age_25_34 or 30.0,
                "35+": profile.audience_age_35_plus or 30.0
            },
            # Pricing
            "price_per_post_instagram": profile.price_per_post_instagram or suggested_prices.get("instagram_post", 0),
            "price_per_video_youtube": profile.price_per_video_youtube or suggested_prices.get("youtube_video", 0),
            "price_per_video_tiktok": profile.price_per_video_tiktok or suggested_prices.get("tiktok_video", 0),
            "average_rating": profile.average_rating or 0,
            "total_campaigns_completed": profile.total_campaigns_completed or 0,
            "has_verification_badge": profile.has_verification_badge or False,
        })
    
    # Get AI recommendations
    recommendations = get_ai_recommendations(
        industry=request.industry,
        description=request.description,
        budget_range=request.budget_range,
        audience_size=request.audience_size,
        preferred_city=request.preferred_city,
        influencers=influencer_data
    )
    
    # Build response with full influencer data
    results = []
    influencer_lookup = {inf["id"]: inf for inf in influencer_data}
    
    for rec in recommendations[:20]:  # Top 20 recommendations
        inf = influencer_lookup.get(rec.influencer_id)
        if inf:
            results.append({
                # Match info
                "match_score": rec.total_score,
                "match_reasons": rec.match_reasons,
                "score_breakdown": {
                    "industry": rec.industry_match,
                    "keywords": rec.keyword_match,
                    "budget": rec.budget_match,
                    "audience": rec.audience_match,
                    "location": rec.location_match,
                    "experience": rec.experience_score,
                },
                # Influencer data
                **inf
            })
    
    return {
        "total_analyzed": len(influencer_data),
        "recommendations": results,
        "search_criteria": {
            "industry": request.industry,
            "description": request.description[:100] + "..." if len(request.description) > 100 else request.description,
            "budget_range": request.budget_range,
            "audience_size": request.audience_size,
            "preferred_city": request.preferred_city,
        }
    }@router.post("/ai/strategy")
async def generate_strategy_endpoint(
    request: dict,  # TODO: Use proper Pydantic model
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user)
):
    """
    Generate a comprehensive campaign strategy based on onboarded inputs.
    """
    from app.services.strategy_generator import generate_campaign_strategy
    
    # Extract inputs from request body
    budget_range = request.get("budget_range", "")
    business_type = request.get("business_type", "Other")
    company_size = request.get("company_size", "Just me")
    target_platforms = request.get("target_platforms", [])
    influencer_categories = request.get("influencer_categories", [])
    brand_name = request.get("brand_name")
    product_description = request.get("product_description")
    
    strategy = generate_campaign_strategy(
        budget_range=budget_range,
        business_type=business_type,
        company_size=company_size,
        target_platforms=target_platforms,
        influencer_categories=influencer_categories,
        brand_name=brand_name,
        product_description=product_description,
        db_session=db
    )
    
    return strategy
