"""
Script to update existing influencers with engagement and demographic data
"""
import random
from app.core.database import SessionLocal
from app.models.user import InfluencerProfile

def update_influencer_metrics():
    db = SessionLocal()
    
    try:
        profiles = db.query(InfluencerProfile).all()
        print(f"Updating metrics for {len(profiles)} influencers...")
        
        for profile in profiles:
            # Generate engagement rates (1% to 12%)
            profile.instagram_engagement_rate = round(random.uniform(1.0, 12.0), 2) if profile.instagram_followers > 0 else 0.0
            profile.youtube_engagement_rate = round(random.uniform(2.0, 15.0), 2) if profile.youtube_subscribers > 0 else 0.0
            profile.tiktok_engagement_rate = round(random.uniform(5.0, 20.0), 2) if profile.tiktok_followers > 0 else 0.0
            
            # Generate audience gender distribution (should sum to 100)
            male_percent = round(random.uniform(20.0, 80.0), 1)
            profile.audience_gender_male = male_percent
            profile.audience_gender_female = 100.0 - male_percent
            
            # Generate audience age distribution (should sum to 100)
            age_18_24 = round(random.uniform(20.0, 60.0), 1)
            age_25_34 = round(random.uniform(20.0, 100.0 - age_18_24 - 10), 1)
            age_35_plus = round(100.0 - age_18_24 - age_25_34, 1)
            
            profile.audience_age_18_24 = age_18_24
            profile.audience_age_25_34 = age_25_34
            profile.audience_age_35_plus = age_35_plus
            
        db.commit()
        print("✅ Successfully updated all influencer metrics!")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    update_influencer_metrics()
