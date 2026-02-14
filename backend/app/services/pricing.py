"""
Dynamic Pricing Service for Influencers

Calculates suggested prices based on:
- Follower count (tier-based)
- Engagement rate
- Content frequency
- Platform-specific multipliers
- Verification status
- Campaign history
"""

from typing import Dict, Optional
from enum import Enum


class InfluencerTier(Enum):
    NANO = "nano"           # 1K - 10K followers
    MICRO = "micro"         # 10K - 50K followers
    MID = "mid"             # 50K - 500K followers
    MACRO = "macro"         # 500K - 1M followers
    MEGA = "mega"           # 1M+ followers


# Base prices per tier (in INR)
BASE_PRICES = {
    InfluencerTier.NANO: {
        "instagram_post": 500,
        "instagram_story": 200,
        "instagram_reel": 800,
        "youtube_video": 2000,
        "youtube_short": 500,
        "tiktok_video": 400,
    },
    InfluencerTier.MICRO: {
        "instagram_post": 2000,
        "instagram_story": 800,
        "instagram_reel": 3500,
        "youtube_video": 8000,
        "youtube_short": 2000,
        "tiktok_video": 1500,
    },
    InfluencerTier.MID: {
        "instagram_post": 10000,
        "instagram_story": 4000,
        "instagram_reel": 15000,
        "youtube_video": 40000,
        "youtube_short": 10000,
        "tiktok_video": 8000,
    },
    InfluencerTier.MACRO: {
        "instagram_post": 50000,
        "instagram_story": 20000,
        "instagram_reel": 75000,
        "youtube_video": 200000,
        "youtube_short": 50000,
        "tiktok_video": 40000,
    },
    InfluencerTier.MEGA: {
        "instagram_post": 200000,
        "instagram_story": 80000,
        "instagram_reel": 300000,
        "youtube_video": 800000,
        "youtube_short": 200000,
        "tiktok_video": 150000,
    },
}

# Niche multipliers (some niches command higher prices)
NICHE_MULTIPLIERS = {
    "technology": 1.2,
    "tech": 1.2,
    "finance": 1.5,
    "fintech": 1.5,
    "crypto": 1.4,
    "beauty": 1.3,
    "fashion": 1.3,
    "luxury": 1.6,
    "gaming": 1.1,
    "food": 1.0,
    "travel": 1.2,
    "fitness": 1.1,
    "health": 1.2,
    "lifestyle": 1.0,
    "education": 0.9,
    "entertainment": 1.0,
    "music": 1.1,
    "art": 0.9,
    "photography": 1.0,
    "business": 1.3,
    "parenting": 1.0,
    "pets": 0.9,
    "automotive": 1.3,
    "sports": 1.1,
}


def get_influencer_tier(followers: int) -> InfluencerTier:
    """Determine influencer tier based on follower count"""
    if followers < 10000:
        return InfluencerTier.NANO
    elif followers < 50000:
        return InfluencerTier.MICRO
    elif followers < 500000:
        return InfluencerTier.MID
    elif followers < 1000000:
        return InfluencerTier.MACRO
    else:
        return InfluencerTier.MEGA


def calculate_engagement_multiplier(engagement_rate: float) -> float:
    """
    Calculate price multiplier based on engagement rate
    Average engagement rates:
    - Instagram: 1-3%
    - YouTube: 2-4%
    - TikTok: 3-6%
    """
    if engagement_rate <= 0:
        return 0.8  # Penalty for no engagement data
    elif engagement_rate < 1:
        return 0.9  # Below average
    elif engagement_rate < 3:
        return 1.0  # Average
    elif engagement_rate < 5:
        return 1.2  # Good
    elif engagement_rate < 8:
        return 1.4  # Great
    else:
        return 1.6  # Exceptional


def calculate_verification_multiplier(is_verified: bool, has_badge: bool) -> float:
    """Verified accounts command higher prices"""
    multiplier = 1.0
    if is_verified:
        multiplier += 0.1
    if has_badge:
        multiplier += 0.15
    return multiplier


def calculate_campaign_history_multiplier(completed_campaigns: int, average_rating: float) -> float:
    """
    Experienced influencers with good ratings can charge more
    """
    multiplier = 1.0
    
    # Experience bonus
    if completed_campaigns >= 50:
        multiplier += 0.3
    elif completed_campaigns >= 20:
        multiplier += 0.2
    elif completed_campaigns >= 10:
        multiplier += 0.1
    elif completed_campaigns >= 5:
        multiplier += 0.05
    
    # Rating bonus/penalty
    if average_rating >= 4.5:
        multiplier += 0.2
    elif average_rating >= 4.0:
        multiplier += 0.1
    elif average_rating < 3.0 and completed_campaigns > 0:
        multiplier -= 0.1
    
    return multiplier


def calculate_niche_multiplier(specialization: str, niches: list) -> float:
    """
    Calculate multiplier based on niche
    Some niches (finance, luxury, tech) command higher prices
    """
    max_multiplier = 1.0
    
    # Check specialization
    if specialization:
        spec_lower = specialization.lower()
        for niche, mult in NICHE_MULTIPLIERS.items():
            if niche in spec_lower:
                max_multiplier = max(max_multiplier, mult)
    
    # Check niches array
    if niches:
        for niche in niches:
            niche_lower = niche.lower()
            for key, mult in NICHE_MULTIPLIERS.items():
                if key in niche_lower:
                    max_multiplier = max(max_multiplier, mult)
    
    return max_multiplier


def calculate_suggested_prices(
    instagram_followers: int = 0,
    instagram_engagement: float = 0,
    instagram_verified: bool = False,
    youtube_subscribers: int = 0,
    youtube_engagement: float = 0,
    youtube_verified: bool = False,
    tiktok_followers: int = 0,
    tiktok_engagement: float = 0,
    tiktok_verified: bool = False,
    specialization: str = "",
    niches: list = None,
    completed_campaigns: int = 0,
    average_rating: float = 0,
    has_verification_badge: bool = False,
) -> Dict[str, float]:
    """
    Calculate suggested prices for all content types
    
    Returns a dictionary with suggested prices for each platform/content type
    """
    niches = niches or []
    
    # Calculate common multipliers
    niche_mult = calculate_niche_multiplier(specialization, niches)
    history_mult = calculate_campaign_history_multiplier(completed_campaigns, average_rating)
    
    prices = {}
    
    # Instagram prices
    if instagram_followers > 0:
        tier = get_influencer_tier(instagram_followers)
        engagement_mult = calculate_engagement_multiplier(instagram_engagement)
        verification_mult = calculate_verification_multiplier(instagram_verified, has_verification_badge)
        
        base = BASE_PRICES[tier]
        total_mult = niche_mult * engagement_mult * verification_mult * history_mult
        
        prices["instagram_post"] = round(base["instagram_post"] * total_mult, -2)  # Round to nearest 100
        prices["instagram_story"] = round(base["instagram_story"] * total_mult, -2)
        prices["instagram_reel"] = round(base["instagram_reel"] * total_mult, -2)
    
    # YouTube prices
    if youtube_subscribers > 0:
        tier = get_influencer_tier(youtube_subscribers)
        engagement_mult = calculate_engagement_multiplier(youtube_engagement)
        verification_mult = calculate_verification_multiplier(youtube_verified, has_verification_badge)
        
        base = BASE_PRICES[tier]
        total_mult = niche_mult * engagement_mult * verification_mult * history_mult
        
        prices["youtube_video"] = round(base["youtube_video"] * total_mult, -2)
        prices["youtube_short"] = round(base["youtube_short"] * total_mult, -2)
    
    # TikTok prices
    if tiktok_followers > 0:
        tier = get_influencer_tier(tiktok_followers)
        engagement_mult = calculate_engagement_multiplier(tiktok_engagement)
        verification_mult = calculate_verification_multiplier(tiktok_verified, has_verification_badge)
        
        base = BASE_PRICES[tier]
        total_mult = niche_mult * engagement_mult * verification_mult * history_mult
        
        prices["tiktok_video"] = round(base["tiktok_video"] * total_mult, -2)
    
    return prices


def get_price_breakdown(
    instagram_followers: int = 0,
    instagram_engagement: float = 0,
    youtube_subscribers: int = 0,
    youtube_engagement: float = 0,
    tiktok_followers: int = 0,
    tiktok_engagement: float = 0,
    specialization: str = "",
    niches: list = None,
    completed_campaigns: int = 0,
    average_rating: float = 0,
    instagram_verified: bool = False,
    youtube_verified: bool = False,
    tiktok_verified: bool = False,
    has_verification_badge: bool = False,
) -> Dict:
    """
    Get a detailed breakdown of pricing factors
    """
    niches = niches or []
    total_followers = instagram_followers + youtube_subscribers + tiktok_followers
    
    # Determine overall tier
    tier = get_influencer_tier(max(instagram_followers, youtube_subscribers, tiktok_followers))
    
    # Calculate suggested prices with all parameters
    suggested = calculate_suggested_prices(
        instagram_followers=instagram_followers,
        instagram_engagement=instagram_engagement,
        instagram_verified=instagram_verified,
        youtube_subscribers=youtube_subscribers,
        youtube_engagement=youtube_engagement,
        youtube_verified=youtube_verified,
        tiktok_followers=tiktok_followers,
        tiktok_engagement=tiktok_engagement,
        tiktok_verified=tiktok_verified,
        specialization=specialization,
        niches=niches,
        completed_campaigns=completed_campaigns,
        average_rating=average_rating,
        has_verification_badge=has_verification_badge,
    )
    
    return {
        "tier": tier.value,
        "tier_description": {
            "nano": "Nano Influencer (1K-10K)",
            "micro": "Micro Influencer (10K-50K)",
            "mid": "Mid-tier Influencer (50K-500K)",
            "macro": "Macro Influencer (500K-1M)",
            "mega": "Mega Influencer (1M+)",
        }.get(tier.value, "Unknown"),
        "total_followers": total_followers,
        "niche_multiplier": calculate_niche_multiplier(specialization, niches),
        "experience_multiplier": calculate_campaign_history_multiplier(completed_campaigns, average_rating),
        "suggested_prices": suggested,
        # Add individual platform prices for easy access
        "instagram_post": suggested.get("instagram_post", 0),
        "youtube_video": suggested.get("youtube_video", 0),
        "tiktok_video": suggested.get("tiktok_video", 0),
        "pricing_factors": [
            f"Based on {tier.value} tier ({total_followers:,} total followers)",
            f"Niche: {specialization or 'General'}",
            f"Experience: {completed_campaigns} campaigns completed",
            f"Rating: {average_rating:.1f}/5.0" if average_rating > 0 else "No ratings yet",
        ]
    }
