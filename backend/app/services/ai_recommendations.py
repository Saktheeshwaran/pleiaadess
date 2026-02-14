"""
AI-Powered Influencer Recommendation Service

This service matches brand requirements with the best influencers based on:
- Business industry
- Campaign description/goals
- Budget constraints
- Target audience
- Location preferences
"""

from typing import Dict, List, Optional
import re
from dataclasses import dataclass


# Industry to niche/specialization mappings
INDUSTRY_NICHE_MAP = {
    "technology": {
        "niches": ["technology", "tech", "gadgets", "software", "ai", "startups", "coding", "electronics"],
        "specializations": ["Technology", "Gaming", "Education"],
        "keywords": ["app", "software", "tech", "digital", "innovation", "startup", "saas", "ai", "machine learning"]
    },
    "fashion": {
        "niches": ["fashion", "style", "clothing", "apparel", "luxury", "street style", "ethnic wear"],
        "specializations": ["Fashion", "Lifestyle", "Beauty"],
        "keywords": ["fashion", "style", "clothing", "apparel", "designer", "boutique", "brand", "wear", "outfit"]
    },
    "beauty": {
        "niches": ["beauty", "makeup", "skincare", "haircare", "cosmetics", "wellness"],
        "specializations": ["Beauty", "Lifestyle", "Fashion"],
        "keywords": ["beauty", "skincare", "makeup", "cosmetic", "hair", "salon", "spa", "wellness"]
    },
    "food": {
        "niches": ["food", "cooking", "restaurant", "recipes", "baking", "street food", "vegan"],
        "specializations": ["Food", "Cooking", "Lifestyle"],
        "keywords": ["food", "restaurant", "cafe", "recipe", "cooking", "cuisine", "dining", "chef", "meal"]
    },
    "fitness": {
        "niches": ["fitness", "gym", "yoga", "health", "nutrition", "workout", "sports"],
        "specializations": ["Fitness", "Health", "Sports", "Lifestyle"],
        "keywords": ["fitness", "gym", "health", "workout", "exercise", "training", "nutrition", "protein"]
    },
    "travel": {
        "niches": ["travel", "tourism", "adventure", "hotels", "destinations", "solo travel"],
        "specializations": ["Travel", "Lifestyle", "Photography"],
        "keywords": ["travel", "tourism", "hotel", "resort", "destination", "vacation", "trip", "adventure"]
    },
    "finance": {
        "niches": ["finance", "investing", "crypto", "fintech", "banking", "insurance"],
        "specializations": ["Finance", "Business", "Education"],
        "keywords": ["finance", "bank", "invest", "trading", "crypto", "insurance", "loan", "fintech", "money"]
    },
    "education": {
        "niches": ["education", "learning", "courses", "training", "edtech", "career"],
        "specializations": ["Education", "Technology", "Business"],
        "keywords": ["education", "learning", "course", "training", "school", "college", "skill", "career"]
    },
    "ecommerce": {
        "niches": ["shopping", "deals", "products", "reviews", "lifestyle"],
        "specializations": ["Lifestyle", "Fashion", "Technology"],
        "keywords": ["shop", "store", "product", "deal", "discount", "online", "ecommerce", "buy"]
    },
    "healthcare": {
        "niches": ["health", "medical", "wellness", "ayurveda", "mental health"],
        "specializations": ["Health", "Fitness", "Lifestyle"],
        "keywords": ["health", "medical", "hospital", "doctor", "wellness", "clinic", "care", "therapy"]
    },
    "entertainment": {
        "niches": ["entertainment", "movies", "music", "comedy", "dance", "shows"],
        "specializations": ["Entertainment", "Music", "Dance", "Comedy"],
        "keywords": ["entertainment", "movie", "music", "show", "event", "concert", "comedy", "dance"]
    },
    "automotive": {
        "niches": ["automotive", "cars", "bikes", "ev", "reviews", "road trips"],
        "specializations": ["Automotive", "Technology", "Travel"],
        "keywords": ["car", "bike", "vehicle", "auto", "motor", "ev", "electric", "drive"]
    },
    "realestate": {
        "niches": ["real estate", "property", "homes", "interior", "architecture"],
        "specializations": ["Lifestyle", "Business", "DIY"],
        "keywords": ["property", "real estate", "home", "apartment", "interior", "construction", "building"]
    },
    "gaming": {
        "niches": ["gaming", "esports", "mobile games", "pc gaming", "streaming"],
        "specializations": ["Gaming", "Technology", "Entertainment"],
        "keywords": ["game", "gaming", "esports", "stream", "player", "tournament", "console"]
    }
}

# Budget ranges in INR
BUDGET_RANGES = {
    "low": {"min": 0, "max": 10000, "label": "₹0 - ₹10,000"},
    "medium": {"min": 10000, "max": 50000, "label": "₹10,000 - ₹50,000"},
    "high": {"min": 50000, "max": 200000, "label": "₹50,000 - ₹2,00,000"},
    "premium": {"min": 200000, "max": float('inf'), "label": "₹2,00,000+"}
}

# Audience size preferences
AUDIENCE_SIZE = {
    "nano": {"min": 1000, "max": 10000, "label": "Nano (1K-10K) - High engagement, niche audience"},
    "micro": {"min": 10000, "max": 50000, "label": "Micro (10K-50K) - Good engagement, targeted reach"},
    "mid": {"min": 50000, "max": 500000, "label": "Mid-tier (50K-500K) - Balanced reach and engagement"},
    "macro": {"min": 500000, "max": 1000000, "label": "Macro (500K-1M) - Wide reach"},
    "mega": {"min": 1000000, "max": float('inf'), "label": "Mega (1M+) - Maximum visibility"}
}


@dataclass
class MatchScore:
    """Represents how well an influencer matches brand requirements"""
    influencer_id: int
    user_id: int
    total_score: float  # 0-100
    industry_match: float
    keyword_match: float
    budget_match: float
    audience_match: float
    engagement_match: float
    location_match: float
    experience_score: float
    match_reasons: List[str]


def extract_keywords(text: str) -> List[str]:
    """Extract meaningful keywords from text"""
    if not text:
        return []
    
    # Convert to lowercase and split by non-alphanumeric characters
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    
    # Remove common stop words
    stop_words = {'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 
                  'her', 'was', 'one', 'our', 'out', 'has', 'have', 'been', 'more', 'when',
                  'who', 'will', 'with', 'this', 'that', 'from', 'they', 'want', 'need',
                  'looking', 'promote', 'want', 'their', 'about', 'would', 'like'}
    
    return [w for w in words if w not in stop_words]


def calculate_keyword_match(description_keywords: List[str], influencer_data: dict, industry_keywords: List[str]) -> float:
    """Calculate how well influencer matches based on keywords"""
    if not description_keywords and not industry_keywords:
        return 50.0  # Neutral score if no keywords
    
    all_search_keywords = set(description_keywords + industry_keywords)
    
    # Get influencer's keywords from bio, specialization, niches
    influencer_text = " ".join([
        influencer_data.get('bio', '') or '',
        influencer_data.get('specialization', '') or '',
        " ".join(influencer_data.get('niches', []) or [])
    ]).lower()
    
    influencer_keywords = set(extract_keywords(influencer_text))
    
    if not all_search_keywords:
        return 50.0
    
    # Calculate match percentage
    matches = all_search_keywords.intersection(influencer_keywords)
    match_ratio = len(matches) / len(all_search_keywords) if all_search_keywords else 0
    
    return min(100.0, match_ratio * 100 + 30)  # Base score + match bonus


def calculate_industry_match(industry: str, influencer_data: dict) -> tuple:
    """Calculate industry match score and get match reasons"""
    if not industry or industry not in INDUSTRY_NICHE_MAP:
        return 50.0, []
    
    industry_config = INDUSTRY_NICHE_MAP[industry]
    match_reasons = []
    score = 0
    
    # Check specialization match
    influencer_spec = (influencer_data.get('specialization') or '').lower()
    for spec in industry_config['specializations']:
        if spec.lower() in influencer_spec or influencer_spec in spec.lower():
            score += 40
            match_reasons.append(f"Specializes in {spec}")
            break
    
    # Check niche match
    influencer_niches = [n.lower() for n in (influencer_data.get('niches') or [])]
    matching_niches = []
    for niche in industry_config['niches']:
        for inf_niche in influencer_niches:
            if niche in inf_niche or inf_niche in niche:
                matching_niches.append(inf_niche.title())
                score += 15
                break
    
    if matching_niches:
        match_reasons.append(f"Relevant niches: {', '.join(matching_niches[:3])}")
    
    return min(100.0, max(30.0, score)), match_reasons


def calculate_budget_match(budget_range: str, influencer_data: dict) -> float:
    """Check if influencer pricing fits within budget"""
    if not budget_range or budget_range not in BUDGET_RANGES:
        return 70.0  # Neutral if no budget specified
    
    budget = BUDGET_RANGES[budget_range]
    
    # Get influencer's minimum price
    prices = [
        influencer_data.get('price_per_post_instagram', 0) or 0,
        influencer_data.get('price_per_video_youtube', 0) or 0,
        influencer_data.get('price_per_video_tiktok', 0) or 0
    ]
    min_price = min(p for p in prices if p > 0) if any(prices) else 0
    
    if min_price == 0:
        return 60.0  # Unknown pricing
    
    if min_price <= budget['max']:
        if min_price >= budget['min']:
            return 100.0  # Perfect match
        else:
            return 80.0  # Under budget (good!)
    else:
        # Over budget - calculate how much
        over_ratio = min_price / budget['max']
        if over_ratio < 1.5:
            return 50.0  # Slightly over
        else:
            return 20.0  # Way over budget


def calculate_audience_match(audience_size: str, influencer_data: dict) -> float:
    """Check if influencer audience size matches requirements"""
    if not audience_size or audience_size not in AUDIENCE_SIZE:
        return 70.0
    
    size_config = AUDIENCE_SIZE[audience_size]
    
    # Get total followers
    total_followers = (
        (influencer_data.get('instagram_followers') or 0) +
        (influencer_data.get('youtube_subscribers') or 0) +
        (influencer_data.get('tiktok_followers') or 0)
    )
    
    if size_config['min'] <= total_followers <= size_config['max']:
        return 100.0  # Perfect match
    elif total_followers < size_config['min']:
        ratio = total_followers / size_config['min']
        return max(40.0, ratio * 80)
    else:
        # Larger than requested - still good but not perfect
        return 80.0


def calculate_engagement_score(influencer_data: dict) -> float:
    """Score based on engagement rates across platforms"""
    rates = [
        influencer_data.get('instagram_engagement_rate', 0) or 0,
        influencer_data.get('youtube_engagement_rate', 0) or 0,
        influencer_data.get('tiktok_engagement_rate', 0) or 0
    ]
    max_rate = max(rates) if any(rates) else 0
    
    if max_rate == 0:
        return 50.0  # Base score
    
    # Engagement rate scoring (Typical good rates: IG: 1-3%, YT: 2-5%, TT: 5-15%)
    # We'll normalize anything above 10% as 100
    return min(100.0, max_rate * 10.0)


def calculate_location_match(preferred_city: str, influencer_data: dict) -> float:
    """Check if influencer is in preferred location"""
    if not preferred_city:
        return 70.0
    
    influencer_city = (influencer_data.get('city') or '').lower()
    
    if preferred_city.lower() in influencer_city or influencer_city in preferred_city.lower():
        return 100.0
    
    # Same state is still good
    influencer_state = (influencer_data.get('state') or '').lower()
    if 'tamil nadu' in influencer_state:
        return 70.0
    
    return 50.0


def calculate_experience_score(influencer_data: dict) -> float:
    """Score based on experience and ratings"""
    campaigns = influencer_data.get('total_campaigns_completed') or 0
    rating = influencer_data.get('average_rating') or 0
    verified = influencer_data.get('has_verification_badge') or False
    
    score = 50.0  # Base score
    
    # Campaign experience bonus
    if campaigns >= 20:
        score += 20
    elif campaigns >= 10:
        score += 15
    elif campaigns >= 5:
        score += 10
    
    # Rating bonus
    if rating >= 4.5:
        score += 20
    elif rating >= 4.0:
        score += 15
    elif rating >= 3.5:
        score += 10
    
    # Verification bonus
    if verified:
        score += 10
    
    return min(100.0, score)


def get_ai_recommendations(
    industry: str,
    description: str,
    budget_range: str = None,
    audience_size: str = None,
    preferred_city: str = None,
    influencers: List[dict] = None
) -> List[MatchScore]:
    """
    Main AI recommendation function that scores and ranks influencers
    
    Args:
        industry: Business industry (e.g., 'technology', 'fashion')
        description: Brand's campaign description/goals
        budget_range: Budget preference ('low', 'medium', 'high', 'premium')
        audience_size: Preferred audience size ('nano', 'micro', 'mid', 'macro', 'mega')
        preferred_city: Preferred influencer location
        influencers: List of influencer data dicts from database
    
    Returns:
        List of MatchScore objects sorted by total_score (highest first)
    """
    if not influencers:
        return []
    
    # Extract keywords from description
    description_keywords = extract_keywords(description)
    
    # Get industry-specific keywords
    industry_keywords = []
    if industry in INDUSTRY_NICHE_MAP:
        industry_keywords = INDUSTRY_NICHE_MAP[industry].get('keywords', [])
    
    results = []
    
    for inf in influencers:
        industry_score, match_reasons = calculate_industry_match(industry, inf)
        keyword_score = calculate_keyword_match(description_keywords, inf, industry_keywords)
        budget_score = calculate_budget_match(budget_range, inf)
        audience_score = calculate_audience_match(audience_size, inf)
        engagement_score = calculate_engagement_score(inf)
        location_score = calculate_location_match(preferred_city, inf)
        experience_score = calculate_experience_score(inf)
        
        # Weighted total score
        # Industry and keywords are most important, followed by engagement and budget
        total_score = (
            industry_score * 0.20 +
            keyword_score * 0.20 +
            engagement_score * 0.15 +
            budget_score * 0.15 +
            audience_score * 0.15 +
            location_score * 0.05 +
            experience_score * 0.10
        )
        
        # Build match reasons
        reasons = list(match_reasons)  # Start with industry reasons
        
        # Add budget reason
        if budget_score >= 80:
            reasons.append("Fits your budget")
        
        # Add audience reason
        total_followers = (
            (inf.get('instagram_followers') or 0) +
            (inf.get('youtube_subscribers') or 0) +
            (inf.get('tiktok_followers') or 0)
        )
        if total_followers > 0:
            if total_followers >= 100000:
                reasons.append(f"{total_followers:,} total reach")
            else:
                reasons.append(f"{total_followers:,} engaged followers")
        
        # Add location reason
        if location_score >= 80 and inf.get('city'):
            reasons.append(f"Based in {inf.get('city')}")
        
        # Add experience reason
        if experience_score >= 70:
            campaigns = inf.get('total_campaigns_completed') or 0
            rating = inf.get('average_rating') or 0
            if campaigns > 0 and rating > 0:
                reasons.append(f"{campaigns} campaigns, {rating:.1f}★ rating")
        
        results.append(MatchScore(
            influencer_id=inf.get('id'),
            user_id=inf.get('user_id'),
            total_score=round(total_score, 1),
            industry_match=round(industry_score, 1),
            keyword_match=round(keyword_score, 1),
            budget_match=round(budget_score, 1),
            audience_match=round(audience_score, 1),
            engagement_match=round(engagement_score, 1),
            location_match=round(location_score, 1),
            experience_score=round(experience_score, 1),
            match_reasons=reasons[:4]  # Top 4 reasons
        ))
    
    # Sort by total score descending
    results.sort(key=lambda x: x.total_score, reverse=True)
    
    return results


# Export constants for frontend dropdowns
def get_industries():
    """Get list of industries for dropdown"""
    return [
        {"value": "technology", "label": "Technology & Software"},
        {"value": "fashion", "label": "Fashion & Apparel"},
        {"value": "beauty", "label": "Beauty & Cosmetics"},
        {"value": "food", "label": "Food & Beverages"},
        {"value": "fitness", "label": "Fitness & Health"},
        {"value": "travel", "label": "Travel & Tourism"},
        {"value": "finance", "label": "Finance & Banking"},
        {"value": "education", "label": "Education & EdTech"},
        {"value": "ecommerce", "label": "E-commerce & Retail"},
        {"value": "healthcare", "label": "Healthcare & Wellness"},
        {"value": "entertainment", "label": "Entertainment & Media"},
        {"value": "automotive", "label": "Automotive"},
        {"value": "realestate", "label": "Real Estate & Property"},
        {"value": "gaming", "label": "Gaming & Esports"},
    ]


def get_budget_options():
    """Get budget options for dropdown"""
    return [
        {"value": "low", "label": BUDGET_RANGES["low"]["label"]},
        {"value": "medium", "label": BUDGET_RANGES["medium"]["label"]},
        {"value": "high", "label": BUDGET_RANGES["high"]["label"]},
        {"value": "premium", "label": BUDGET_RANGES["premium"]["label"]},
    ]


def get_audience_options():
    """Get audience size options for dropdown"""
    return [
        {"value": "nano", "label": AUDIENCE_SIZE["nano"]["label"]},
        {"value": "micro", "label": AUDIENCE_SIZE["micro"]["label"]},
        {"value": "mid", "label": AUDIENCE_SIZE["mid"]["label"]},
        {"value": "macro", "label": AUDIENCE_SIZE["macro"]["label"]},
        {"value": "mega", "label": AUDIENCE_SIZE["mega"]["label"]},
    ]
