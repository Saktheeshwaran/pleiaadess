"""
Social Media Profile API
Endpoints for fetching social media profile data from URLs.
"""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, HttpUrl
from typing import List, Optional, Dict, Any
from app.services.social_media_fetcher import SocialMediaFetcher, get_social_profile

router = APIRouter()


class SocialMediaURLRequest(BaseModel):
    """Request body for fetching social media profile"""
    url: str
    platform: Optional[str] = None
    
    class Config:
        json_schema_extra = {
            "example": {
                "url": "https://instagram.com/cristiano"
            }
        }


class MultipleURLsRequest(BaseModel):
    """Request body for fetching multiple social media profiles"""
    urls: List[str]
    
    class Config:
        json_schema_extra = {
            "example": {
                "urls": [
                    "https://instagram.com/cristiano",
                    "https://youtube.com/@MrBeast",
                    "https://tiktok.com/@khaby.lame"
                ]
            }
        }


class SocialMediaProfileResponse(BaseModel):
    """Response containing social media profile data"""
    platform: str
    username: str
    profile_url: str
    display_name: Optional[str] = None
    bio: Optional[str] = None
    profile_image: Optional[str] = None
    followers: int = 0
    following: int = 0
    posts_count: int = 0
    is_verified: bool = False
    engagement_rate: float = 0.0
    extra_data: Dict[str, Any] = {}
    error: Optional[str] = None
    success: bool = False


@router.post("/fetch-profile", response_model=SocialMediaProfileResponse)
async def fetch_social_profile(request: SocialMediaURLRequest):
    """
    Fetch public profile data from a social media URL.
    
    Supported platforms:
    - **YouTube**: Full data (subscribers, videos, views) - Works best with YOUTUBE_API_KEY
    - **Facebook**: Page data (followers, likes) - Uses your Facebook App credentials
    - **Instagram**: Profile data (followers, posts) - Requires RAPIDAPI_KEY
    - **TikTok**: Profile data (followers, likes) - Requires RAPIDAPI_KEY
    - **Twitter/X**: Limited (requires paid API)
    
    Example:
    ```
    POST /api/v1/social/fetch-profile
    {"url": "https://instagram.com/cristiano"}
    ```
    """
    try:
        profile = await SocialMediaFetcher.fetch_profile(request.url, request.platform)
        return profile.to_dict()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/fetch-multiple", response_model=List[SocialMediaProfileResponse])
async def fetch_multiple_profiles(request: MultipleURLsRequest):
    """
    Fetch profile data from multiple social media URLs in one request.
    
    Maximum 10 URLs per request.
    
    Example:
    ```
    POST /api/v1/social/fetch-multiple
    {
        "urls": [
            "https://instagram.com/cristiano",
            "https://youtube.com/@MrBeast"
        ]
    }
    ```
    """
    if len(request.urls) > 10:
        raise HTTPException(
            status_code=400, 
            detail="Maximum 10 URLs allowed per request"
        )
    
    try:
        profiles = await SocialMediaFetcher.fetch_multiple(request.urls)
        return [p.to_dict() for p in profiles]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/detect-platform")
async def detect_platform(url: str = Query(..., description="Social media URL to analyze")):
    """
    Detect which social media platform a URL belongs to and extract the username.
    
    Example:
    ```
    GET /api/v1/social/detect-platform?url=https://instagram.com/cristiano
    ```
    
    Returns:
    ```json
    {
        "platform": "instagram",
        "username": "cristiano",
        "supported": true
    }
    ```
    """
    platform = SocialMediaFetcher.detect_platform(url)
    username = None
    
    if platform:
        username = SocialMediaFetcher.extract_username(url, platform)
    
    return {
        "url": url,
        "platform": platform,
        "username": username,
        "supported": platform is not None
    }


@router.get("/supported-platforms")
async def get_supported_platforms():
    """
    Get list of supported social media platforms and their data availability.
    """
    return {
        "platforms": [
            {
                "name": "youtube",
                "display_name": "YouTube",
                "icon": "🎬",
                "data_available": ["subscribers", "videos", "total_views", "channel_info"],
                "api_required": "YOUTUBE_API_KEY (optional, improves data)",
                "status": "fully_supported"
            },
            {
                "name": "facebook",
                "display_name": "Facebook",
                "icon": "📘",
                "data_available": ["page_followers", "page_likes", "page_info"],
                "api_required": "FACEBOOK_CLIENT_ID, FACEBOOK_CLIENT_SECRET",
                "note": "Only works for public Facebook Pages, not personal profiles",
                "status": "pages_only"
            },
            {
                "name": "instagram",
                "display_name": "Instagram", 
                "icon": "📸",
                "data_available": ["followers", "following", "posts", "bio", "verified_status"],
                "api_required": "RAPIDAPI_KEY",
                "status": "requires_rapidapi"
            },
            {
                "name": "tiktok",
                "display_name": "TikTok",
                "icon": "🎵",
                "data_available": ["followers", "following", "videos", "likes", "bio"],
                "api_required": "RAPIDAPI_KEY",
                "status": "requires_rapidapi"
            },
            {
                "name": "twitter",
                "display_name": "Twitter/X",
                "icon": "🐦",
                "data_available": [],
                "api_required": "Twitter API v2 (Paid - $100/month)",
                "status": "not_available"
            }
        ],
        "recommended_setup": {
            "free": ["YouTube (basic)", "Facebook Pages"],
            "with_rapidapi": ["Instagram", "TikTok", "YouTube (enhanced)"],
            "rapidapi_url": "https://rapidapi.com/",
            "note": "RapidAPI has free tiers with limited requests per month"
        }
    }
