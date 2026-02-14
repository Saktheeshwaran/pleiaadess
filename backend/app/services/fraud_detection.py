"""
Fraud Detection Service
Detects suspicious activity and prevents fraud
"""
from datetime import datetime, timedelta
from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, and_

from app.models.user import User
from app.models.campaign import Campaign, InfluencerCampaign


class FraudDetectionService:
    """Service to detect and prevent fraudulent activity"""
    
    def __init__(self, db: Session):
        self.db = db
    
    def check_duplicate_applications(self, user_id: int, campaign_id: int) -> bool:
        """Check if user already applied to campaign"""
        existing = self.db.query(InfluencerCampaign).filter(
            and_(
                InfluencerCampaign.influencer_id == user_id,
                InfluencerCampaign.campaign_id == campaign_id
            )
        ).first()
        return existing is not None
    
    def check_suspicious_application_rate(self, user_id: int, hours: int = 24, max_applications: int = 20) -> Dict:
        """Check if user is applying to too many campaigns (bot-like behavior)"""
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        
        recent_applications = self.db.query(InfluencerCampaign).filter(
            and_(
                InfluencerCampaign.influencer_id == user_id,
                InfluencerCampaign.created_at >= cutoff
            )
        ).count()
        
        is_suspicious = recent_applications >= max_applications
        
        return {
            "is_suspicious": is_suspicious,
            "applications_in_period": recent_applications,
            "max_allowed": max_applications,
            "period_hours": hours
        }
    
    def check_new_account_risk(self, user: User) -> Dict:
        """Check if account is too new (potential fraud risk)"""
        now = datetime.utcnow()
        created_at = user.created_at.replace(tzinfo=None) if user.created_at and user.created_at.tzinfo else user.created_at
        
        days_old = 0
        if created_at:
            days_old = (now - created_at).days
        
        risk_level = "low"
        if days_old < 1:
            risk_level = "high"
        elif days_old < 7:
            risk_level = "medium"
        
        return {
            "account_age_days": days_old,
            "risk_level": risk_level,
            "is_verified": getattr(user, 'is_verified', False),
            "has_kyc": getattr(user, 'verification_status', '') == 'verified',
            "has_2fa": getattr(user, 'two_fa_enabled', False)
        }
    
    def check_same_ip_multiple_accounts(self, ip_address: str, max_accounts: int = 3) -> Dict:
        """Check if multiple accounts are using same IP (potential multi-accounting)"""
        # This would require IP logging - placeholder for now
        return {
            "is_suspicious": False,
            "accounts_from_ip": 1,
            "max_allowed": max_accounts
        }
    
    def calculate_user_trust_score(self, user: User) -> Dict:
        """Calculate overall trust score for a user"""
        score = 50  # Start at 50
        factors = []
        
        # Email verified (+15)
        # Using is_verified from model
        if getattr(user, 'is_verified', False):
            score += 15
            factors.append({"factor": "email_verified", "points": 15})
        
        # Phone verified (+15)
        if getattr(user, 'phone', None):
            score += 15
            factors.append({"factor": "phone_verified", "points": 15})
        
        # KYC verified (+25)
        # Using verification_status == 'verified'
        if getattr(user, 'verification_status', '') == 'verified':
            score += 25
            factors.append({"factor": "kyc_verified", "points": 25})
        
        # 2FA enabled (+10)
        if getattr(user, 'two_fa_enabled', False):
            score += 10
            factors.append({"factor": "2fa_enabled", "points": 10})
        
        # Account age
        if user.created_at:
            # Multi-timezone support
            now = datetime.utcnow()
            created_at = user.created_at.replace(tzinfo=None) if user.created_at.tzinfo else user.created_at
            days_old = (now - created_at).days
            if days_old >= 30:
                score += 10
                factors.append({"factor": "account_30_days", "points": 10})
            elif days_old >= 7:
                score += 5
                factors.append({"factor": "account_7_days", "points": 5})
        
        # Completed campaigns
        completed = self.db.query(InfluencerCampaign).filter(
            and_(
                InfluencerCampaign.influencer_id == user.id,
                InfluencerCampaign.status == "completed"
            )
        ).count()
        
        if completed >= 10:
            score += 15
            factors.append({"factor": "10_completed_campaigns", "points": 15})
        elif completed >= 5:
            score += 10
            factors.append({"factor": "5_completed_campaigns", "points": 10})
        elif completed >= 1:
            score += 5
            factors.append({"factor": "1_completed_campaign", "points": 5})
        
        # Cap at 100
        score = min(100, score)
        
        trust_level = "high" if score >= 80 else "medium" if score >= 50 else "low"
        
        return {
            "trust_score": score,
            "trust_level": trust_level,
            "factors": factors,
            "recommendations": self._get_trust_recommendations(user, score)
        }
    
    def _get_trust_recommendations(self, user: User, current_score: int) -> List[str]:
        """Get recommendations to improve trust score"""
        recommendations = []
        
        if not getattr(user, 'is_verified', False):
            recommendations.append("Verify your email address (+15 points)")
        if not getattr(user, 'phone', None):
            recommendations.append("Add a phone number (+15 points)")
        if getattr(user, 'verification_status', '') != 'verified':
            recommendations.append("Complete KYC verification (+25 points)")
        if not getattr(user, 'two_fa_enabled', False):
            recommendations.append("Enable two-factor authentication (+10 points)")
        
        return recommendations
    
    def validate_proof_submission(self, proof_data: dict) -> Dict:
        """Validate proof submission for potential fraud"""
        issues = []
        warnings = []
        
        post_url = proof_data.get("post_url", "")
        
        # Check URL format
        if not post_url.startswith("https://"):
            issues.append("Post URL must use HTTPS")
        
        # Check for known platforms
        valid_platforms = [
            "instagram.com", "youtube.com", "tiktok.com", 
            "twitter.com", "x.com", "facebook.com"
        ]
        is_valid_platform = any(p in post_url.lower() for p in valid_platforms)
        if not is_valid_platform:
            issues.append("Post must be from a supported social platform")
        
        # Check for suspicious metrics
        views = proof_data.get("views", 0)
        likes = proof_data.get("likes", 0)
        
        if views > 0 and likes > 0:
            engagement_rate = (likes / views) * 100
            if engagement_rate > 50:
                warnings.append("Unusually high engagement rate - will be verified")
        
        # Check for immediate high metrics (suspicious)
        if views > 100000 and proof_data.get("posted_within_hours", 0) < 2:
            warnings.append("Very high views for a new post - will be verified")
        
        return {
            "is_valid": len(issues) == 0,
            "issues": issues,
            "warnings": warnings,
            "requires_manual_review": len(warnings) > 0
        }


class PostVerificationService:
    """Service to verify posts are still live and authentic"""
    
    def __init__(self):
        self.verification_history = {}
    
    async def verify_post_exists(self, post_url: str) -> Dict:
        """
        Verify that a post exists and is still live
        In production, this would use platform APIs
        """
        # Placeholder - would use Instagram Graph API, YouTube API, etc.
        return {
            "url": post_url,
            "exists": True,
            "verified_at": datetime.utcnow().isoformat(),
            "method": "manual_check_required",
            "note": "Automated verification requires platform API integration"
        }
    
    async def check_post_compliance(self, post_url: str, requirements: dict) -> Dict:
        """
        Check if post meets campaign requirements
        In production, this would analyze post content
        """
        return {
            "url": post_url,
            "has_required_tags": None,  # Would check for #Ad, #Sponsored
            "mentions_brand": None,     # Would check for @brand mention
            "content_appropriate": None,
            "requires_manual_review": True
        }
    
    async def schedule_verification(self, proof_id: int, check_intervals: List[int] = [1, 7, 14, 30]) -> Dict:
        """
        Schedule periodic verification checks to ensure post stays up
        Intervals in days
        """
        scheduled_checks = []
        now = datetime.utcnow()
        
        for days in check_intervals:
            check_date = now + timedelta(days=days)
            scheduled_checks.append({
                "proof_id": proof_id,
                "check_date": check_date.isoformat(),
                "days_after_posting": days,
                "status": "scheduled"
            })
        
        return {
            "proof_id": proof_id,
            "scheduled_checks": scheduled_checks,
            "total_checks": len(scheduled_checks)
        }
