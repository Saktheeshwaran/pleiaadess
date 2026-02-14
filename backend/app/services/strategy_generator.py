from typing import List, Dict, Optional
from dataclasses import dataclass
from app.services.ai_recommendations import (
    get_ai_recommendations,
    get_industries
)

@dataclass
class StrategyResponse:
    objective: str
    ideal_profile: str
    platform_strategy: List[Dict[str, str]]
    budget_advice: Dict[str, str]
    recommended_influencers: List[Dict]

def generate_campaign_strategy(
    budget_range: str,
    business_type: str,
    company_size: str,
    target_platforms: List[str],
    influencer_categories: List[str],
    brand_name: Optional[str] = None,
    product_description: Optional[str] = None,
    db_session=None
) -> StrategyResponse:
    """
    Generates a comprehensive campaign strategy based on brand inputs.
    """
    
    # 1. Determine Campaign Objective
    objective = _determine_objective(business_type, company_size)
    
    # 2. Define Ideal Influencer Profile
    ideal_profile = _define_ideal_profile(influencer_categories, objective)
    
    # 3. Create Platform Strategy
    platform_strategy = _create_platform_strategy(target_platforms, business_type)
    
    # 4. Generate Budget Advice
    budget_advice = _generate_budget_advice(budget_range, len(target_platforms))
    
    # 5. Get Recommended Influencers (using existing AI service)
    # Map inputs to existing service params
    industry_map = {
        "Beauty": "beauty", "Fashion": "fashion", "Travel": "travel", 
        "Health & Fitness": "fitness", "Food & Drink": "food", 
        "Technology": "technology", "Finance": "finance"
    }
    
    primary_category = influencer_categories[0] if influencer_categories else "technology"
    mapped_industry = industry_map.get(primary_category, "technology")
    
    # Map budget range to existing service format
    budget_map = {
        "Under $1,000": "low",
        "$1,000 - $5,000": "low",
        "$5,000 - $10,000": "medium",
        "$10,000 - $25,000": "medium",
        "$25,000 - $50,000": "high",
        "$50,000+": "premium"
    }
    mapped_budget = budget_map.get(budget_range, "medium")
    
    # Get influencers from DB if session provided
    recommendations = []
    if db_session:
        from app.models.user import InfluencerProfile
        all_influencers = db_session.query(InfluencerProfile).all()
        
        # Convert to dict for AI service
        influencer_data = [
            {
                "id": p.id,
                "user_id": p.user_id,
                "instagram_followers": p.instagram_followers,
                "youtube_subscribers": p.youtube_subscribers,
                "tiktok_followers": p.tiktok_followers,
                "specialization": p.specialization,
                "niches": p.niches,
                "city": p.city,
                "engagement_rate": p.instagram_engagement_rate or 0, # Simplify
                "average_rating": p.average_rating,
                "price_per_post_instagram": p.price_per_post_instagram
            }
            for p in all_influencers
        ]
        
        # Call existing AI service
        matches = get_ai_recommendations(
            industry=mapped_industry,
            description=product_description or f"Campaign for {primary_category}",
            budget_range=mapped_budget,
            influencers=influencer_data
        )
        
        # Format for response
        recommendations = [
            {
                "id": m.influencer_id,
                "match_score": m.total_score,
                "match_reasons": m.match_reasons,
                # Pass full details if needed, but the current UI might fetch them separately or we can enrich here
            }
            for m in matches[:5] # Top 5
        ]

    return StrategyResponse(
        objective=objective,
        ideal_profile=ideal_profile,
        platform_strategy=platform_strategy,
        budget_advice=budget_advice,
        recommended_influencers=recommendations
    )

def _determine_objective(business_type: str, company_size: str) -> str:
    """Infers campaign objective based on business type and size"""
    if business_type == "E-commerce":
        return "Conversions & Sales - Focus on ROI and tracking verifyable sales."
    elif business_type == "Agency":
        return "Brand Awareness & Reach - Maximizing visibility for your client."
    elif business_type == "Local Business":
        return "Local Foot Traffic & Awareness - Targeting customers in your specific area."
    elif business_type == "Website/App":
        return "App Installs & Signups - Driving direct traffic to your platform."
    
    if company_size == "Just me" or company_size == "2-10":
        return "Content Creation & Brand Trust - Building initial social proof."
        
    return "Brand Authority & Market Leadership"

def _define_ideal_profile(categories: List[str], objective: str) -> str:
    cats_str = ", ".join(categories)
    return f"Micro-influencers (10k-50k followers) in {cats_str} niches. " \
           f"Look for high engagement rates (>3%) rather than just follower count. " \
           f"They should have a authentic voice that aligns with a {objective} goal."

def _create_platform_strategy(platforms: List[str], business_type: str) -> List[Dict[str, str]]:
    strategy = []
    
    for platform in platforms:
        if platform == "Instagram":
            strategy.append({
                "platform": "Instagram",
                "content_type": "Reels & Stories",
                "reason": "Best for visual storytelling and direct product links."
            })
        elif platform == "TikTok":
            strategy.append({
                "platform": "TikTok",
                "content_type": "Short-form Creative Video",
                "reason": "High virality potential and younger audience reach."
            })
        elif platform == "YouTube":
            strategy.append({
                "platform": "YouTube",
                "content_type": "Long-form Review/Tutorial",
                "reason": "Deep-dive content that builds high trust and SEO value."
            })
        elif platform == "UGC":
            strategy.append({
                "platform": "UGC (User Generated Content)",
                "content_type": "Authentic Testimonials",
                "reason": "usable for your own ads to lower CPA."
            })
            
    if not strategy:
        strategy.append({
            "platform": "Instagram & TikTok",
            "content_type": "Mixed Video Strategy",
            "reason": "Standard balanced approach for maximum reach."
        })
        
    return strategy

def _generate_budget_advice(budget_range: str, num_platforms: int) -> Dict[str, str]:
    if "Under" in budget_range or "$1,000 - $5,000" in budget_range:
        return {
            "allocation": "100% on Micro-Influencers",
            "tip": "Focus on 3-5 micro-influencers rather than one big name to diversify risk. Negotiate for usage rights."
        }
    elif "$50,000+" in budget_range:
        return {
            "allocation": "40% Macro, 40% Mid-Tier, 20% Ad Spend",
            "tip": "Use macro influencers for 'hero' content and amplify their posts with paid media."
        }
    else:
        return {
            "allocation": "70% Specific Niche, 30% Broad Appeal",
            "tip": "Test multiple creatives. Save 20% of budget for whitelisting (running ads through influencer accounts)."
        }
