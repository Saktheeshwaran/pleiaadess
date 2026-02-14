"""
Seed script to create diverse brand/advertiser profiles
"""
import random
import sys
import os

# Add the parent directory to the path to import app modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models.user import User, UserRole, AdvertiserProfile
from app.core.security import get_password_hash

BRANDS = [
    {"name": "TechNova Solutions", "industry": "Technology", "website": "https://technova.io"},
    {"name": "Zest Fashion", "industry": "Fashion", "website": "https://zestfashion.com"},
    {"name": "GlowUp Beauty", "industry": "Beauty", "website": "https://glowup.com"},
    {"name": "FitLife Equipment", "industry": "Fitness", "website": "https://fitlife.co"},
    {"name": "GreenGourmet", "industry": "Food", "website": "https://greengourmet.com"},
    {"name": "SwiftTraverse", "industry": "Travel", "website": "https://swifttraverse.com"},
    {"name": "MindfulLiving", "industry": "Lifestyle", "website": "https://mindfulliving.com"},
    {"name": "PixelPlay Gaming", "industry": "Gaming", "website": "https://pixelplay.io"},
    {"name": "WealthWisdom", "industry": "Finance", "website": "https://wealthwisdom.com"},
    {"name": "EduBoost", "industry": "Education", "website": "https://eduboost.edu"},
    {"name": "AutoGear", "industry": "Automotive", "website": "https://autogear.com"},
    {"name": "PurePet", "industry": "Pets", "website": "https://purepet.com"},
    {"name": "HomeHaven", "industry": "DIY & Decor", "website": "https://homehaven.com"},
    {"name": "EcoStyle", "industry": "Sustainable Fashion", "website": "https://ecostyle.com"}
]

MANAGERS = ["Sarah", "James", "Elena", "Marcus", "Aisha", "Kenji", "Priya", "David", "Lucia", "Vikram"]
SURNAMES = ["Chen", "Smith", "Garcia", "Kim", "Muller", "Reddy", "Silva", "Taylor", "Wong", "Patel"]

SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]

def create_sample_brands(count=50):
    db = SessionLocal()
    try:
        created_count = 0
        used_emails = set()
        
        # Get existing emails
        existing_emails = {u.email for u in db.query(User.email).all()}
        used_emails.update(existing_emails)

        print(f"Generating {count} brand profiles...")

        for i in range(count):
            brand_choice = random.choice(BRANDS)
            manager_first = random.choice(MANAGERS)
            manager_last = random.choice(SURNAMES)
            full_name = f"{manager_first} {manager_last}"
            
            # Email generation
            email = f"{manager_first.lower()}.{manager_last.lower()}{random.randint(10, 999)}@{brand_choice['name'].replace(' ', '').lower()}.com"
            
            if email in used_emails:
                continue
            
            used_emails.add(email)

            # Create User
            user = User(
                email=email,
                hashed_password=get_password_hash("BrandPassword123!"),
                full_name=f"{full_name} ({brand_choice['name']})",
                phone=f"+91{random.randint(7000000000, 9999999999)}",
                role=UserRole.ADVERTISER,
                is_active=True,
                is_verified=True,
            )
            db.add(user)
            db.flush()

            # Create Advertiser Profile
            profile = AdvertiserProfile(
                user_id=user.id,
                company_name=brand_choice['name'],
                industry=brand_choice['industry'],
                website=brand_choice['website'],
                company_size=random.choice(SIZES),
                average_rating=round(random.uniform(3.0, 5.0), 1),
                total_campaigns=random.randint(0, 50),
                total_spent=random.uniform(5000, 500000)
            )
            db.add(profile)
            created_count += 1

            if created_count % 10 == 0:
                print(f"Created {created_count} brands...")
                db.commit()

        db.commit()
        print(f"\n✅ Successfully created {created_count} brand profiles!")

    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    create_sample_brands(50)
