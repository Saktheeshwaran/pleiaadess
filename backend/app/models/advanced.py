"""
Advanced features models - AI matching, gamification, referrals, analytics
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Float, Boolean, Enum as SQLEnum, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


# ==================== AI Matching ====================

class MatchingCriteria(str, enum.Enum):
    """Criteria for AI matching"""
    AUDIENCE = "audience"
    ENGAGEMENT = "engagement"
    NICHE = "niche"
    LOCATION = "location"
    BUDGET = "budget"
    PAST_PERFORMANCE = "past_performance"


class InfluencerMatch(Base):
    """AI-generated influencer matches for campaigns"""
    __tablename__ = "influencer_matches"
    
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    influencer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Match score
    match_score = Column(Float, nullable=False)  # 0-100
    confidence = Column(Float)  # AI confidence 0-1
    
    # Match reasons
    audience_match = Column(Float, default=0.0)
    engagement_match = Column(Float, default=0.0)
    niche_match = Column(Float, default=0.0)
    location_match = Column(Float, default=0.0)
    budget_match = Column(Float, default=0.0)
    performance_match = Column(Float, default=0.0)
    
    # Recommendation
    recommended = Column(Boolean, default=False)
    recommendation_reason = Column(Text)
    
    # Status
    viewed_by_advertiser = Column(Boolean, default=False)
    contacted = Column(Boolean, default=False)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    campaign = relationship("Campaign", backref="ai_matches")
    influencer = relationship("User", backref="ai_matches")


# ==================== Gamification ====================

class AchievementType(str, enum.Enum):
    """Types of achievements"""
    FIRST_CAMPAIGN = "first_campaign"
    CAMPAIGNS_COMPLETED = "campaigns_completed"
    PERFECT_RATING = "perfect_rating"
    TOP_EARNER = "top_earner"
    EARLY_ADOPTER = "early_adopter"
    REFERRAL_MASTER = "referral_master"
    VERIFIED_PRO = "verified_pro"
    TRUSTED_PARTNER = "trusted_partner"


class BadgeTier(str, enum.Enum):
    """Badge tier levels"""
    BRONZE = "bronze"
    SILVER = "silver"
    GOLD = "gold"
    PLATINUM = "platinum"
    DIAMOND = "diamond"


class UserPoints(Base):
    """Gamification points system"""
    __tablename__ = "user_points"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # Points
    total_points = Column(Integer, default=0)
    available_points = Column(Integer, default=0)  # After redemptions
    lifetime_points = Column(Integer, default=0)
    
    # Levels
    current_level = Column(Integer, default=1)
    level_progress = Column(Float, default=0.0)  # 0-100%
    
    # Streaks
    login_streak_days = Column(Integer, default=0)
    campaign_streak = Column(Integer, default=0)
    
    # Timestamps
    last_points_earned = Column(DateTime(timezone=True))
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # Relationships
    user = relationship("User", backref="points")
    transactions = relationship("PointTransaction", back_populates="user_points")


class PointTransaction(Base):
    """Point earning/spending history"""
    __tablename__ = "point_transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_points_id = Column(Integer, ForeignKey("user_points.id"), nullable=False)
    
    # Transaction
    points = Column(Integer, nullable=False)  # Positive for earn, negative for spend
    reason = Column(String(100))
    description = Column(Text)
    
    # References
    campaign_id = Column(Integer, ForeignKey("campaigns.id"))
    referral_id = Column(Integer, ForeignKey("referrals.id"))
    
    # Timestamp
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user_points = relationship("UserPoints", back_populates="transactions")


class Achievement(Base):
    """Achievements/badges"""
    __tablename__ = "achievements"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Achievement details
    code = Column(String(50), unique=True, nullable=False)
    name = Column(String(100), nullable=False)
    description = Column(Text)
    achievement_type = Column(SQLEnum(AchievementType))
    tier = Column(SQLEnum(BadgeTier), default=BadgeTier.BRONZE)
    
    # Criteria
    criteria = Column(JSON)  # JSON criteria for earning
    points_reward = Column(Integer, default=0)
    
    # Display
    icon_url = Column(String(100))
    color = Column(String(7))  # Hex color
    
    # Status
    is_active = Column(Boolean, default=True)
    is_hidden = Column(Boolean, default=False)  # Secret achievements
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class UserAchievement(Base):
    """User's earned achievements"""
    __tablename__ = "user_achievements"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    achievement_id = Column(Integer, ForeignKey("achievements.id"), nullable=False)
    
    # Earned details
    earned_at = Column(DateTime(timezone=True), server_default=func.now())
    progress = Column(Float, default=100.0)  # For progressive achievements
    
    # Display
    is_showcased = Column(Boolean, default=False)  # Display on profile
    
    # Relationships
    user = relationship("User", backref="achievements")
    achievement = relationship("Achievement")


class Leaderboard(Base):
    """Leaderboard rankings"""
    __tablename__ = "leaderboards"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Ranking
    rank = Column(Integer)
    score = Column(Float)
    
    # Leaderboard type
    board_type = Column(String(50))  # weekly_earners, top_rated, most_campaigns, etc.
    period = Column(String(20))  # weekly, monthly, all_time
    
    # Timestamps
    period_start = Column(DateTime(timezone=True))
    period_end = Column(DateTime(timezone=True))
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    
    # Relationships
    user = relationship("User", backref="leaderboard_entries")


# ==================== Referral System ====================

class ReferralStatus(str, enum.Enum):
    """Referral status"""
    PENDING = "pending"
    SIGNED_UP = "signed_up"
    VERIFIED = "verified"
    COMPLETED_FIRST_CAMPAIGN = "completed_first_campaign"
    REWARD_PAID = "reward_paid"


class Referral(Base):
    """Referral tracking"""
    __tablename__ = "referrals"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Parties
    referrer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    referred_user_id = Column(Integer, ForeignKey("users.id"))  # Null until signup
    
    # Referral code
    referral_code = Column(String(20), unique=True, nullable=False)
    
    # Status
    status = Column(SQLEnum(ReferralStatus), default=ReferralStatus.PENDING)
    
    # Rewards
    referrer_reward = Column(Float, default=0.0)
    referred_reward = Column(Float, default=0.0)
    referrer_points = Column(Integer, default=0)
    referred_points = Column(Integer, default=0)
    
    # Rewards paid
    referrer_reward_paid = Column(Boolean, default=False)
    referred_reward_paid = Column(Boolean, default=False)
    
    # Tracking
    signup_ip = Column(String(100))
    signup_date = Column(DateTime(timezone=True))
    first_campaign_date = Column(DateTime(timezone=True))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    referrer = relationship("User", foreign_keys=[referrer_id], backref="referrals_made")
    referred_user = relationship("User", foreign_keys=[referred_user_id], backref="referred_by")


# ==================== Advanced Analytics ====================

class UserAnalytics(Base):
    """Advanced user analytics"""
    __tablename__ = "user_analytics"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # Activity metrics
    total_logins = Column(Integer, default=0)
    last_login = Column(DateTime(timezone=True))
    avg_session_duration = Column(Float, default=0.0)  # minutes
    
    # Engagement
    campaigns_viewed = Column(Integer, default=0)
    searches_performed = Column(Integer, default=0)
    messages_sent = Column(Integer, default=0)
    
    # Performance (Influencers)
    avg_campaign_rating = Column(Float, default=0.0)
    total_reach = Column(Integer, default=0)
    avg_engagement_rate = Column(Float, default=0.0)
    completion_rate = Column(Float, default=100.0)
    
    # Performance (Advertisers)
    avg_response_time_hours = Column(Float, default=0.0)
    campaign_success_rate = Column(Float, default=0.0)
    
    # Financial
    total_spent = Column(Float, default=0.0)
    total_earned = Column(Float, default=0.0)
    avg_transaction_value = Column(Float, default=0.0)
    
    # Trends (JSON)
    monthly_trends = Column(JSON)
    category_breakdown = Column(JSON)
    
    # Timestamps
    last_calculated = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", backref="analytics")


class ContentModeration(Base):
    """AI content moderation"""
    __tablename__ = "content_moderation"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Content reference
    content_type = Column(String(50))  # profile, campaign, review, proof
    content_id = Column(Integer)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    # Moderation
    ai_flagged = Column(Boolean, default=False)
    ai_confidence = Column(Float)
    flagged_reasons = Column(JSON)  # List of issues
    
    # Manual review
    reviewed = Column(Boolean, default=False)
    approved = Column(Boolean, default=False)
    reviewed_by = Column(Integer, ForeignKey("users.id"))
    review_notes = Column(Text)
    
    # Actions
    content_removed = Column(Boolean, default=False)
    user_warned = Column(Boolean, default=False)
    
    # Timestamps
    flagged_at = Column(DateTime(timezone=True), server_default=func.now())
    reviewed_at = Column(DateTime(timezone=True))
    
    # Relationships
    user = relationship("User", foreign_keys=[user_id], backref="moderation_flags")
    reviewer = relationship("User", foreign_keys=[reviewed_by])
