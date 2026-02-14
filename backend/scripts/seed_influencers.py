"""
Seed script to create 500 sample influencers with diverse profiles
"""
import random
import sys
import os

# Add the parent directory to the path to import app modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models.user import User, UserRole, InfluencerProfile
from app.core.security import get_password_hash

# Sample data for generating diverse profiles
FIRST_NAMES = [
    "Aisha", "Rahul", "Priya", "Arjun", "Sneha", "Vikram", "Ananya", "Rohan",
    "Kavya", "Amit", "Meera", "Karan", "Divya", "Aditya", "Neha", "Siddharth",
    "Pooja", "Varun", "Ishita", "Nikhil", "Riya", "Manish", "Shruti", "Akash",
    "Tanvi", "Rajesh", "Simran", "Deepak", "Anjali", "Harsh", "Kritika", "Gaurav",
    "Sakshi", "Vivek", "Nidhi", "Mohit", "Swati", "Kunal", "Bhavna", "Rohit",
    "Megha", "Abhishek", "Pallavi", "Sandeep", "Komal", "Pranav", "Ritika", "Tushar",
    "Aditi", "Suresh", "Lakshmi", "Krishna", "Radha", "Gopal", "Sita", "Ram",
    "Venkat", "Sunita", "Ramesh", "Geeta", "Mohan", "Lakshman", "Bharti", "Naveen",
    "Padma", "Vijay", "Uma", "Shyam", "Ganga", "Hari", "Sarita", "Dinesh",
    "Kamala", "Sunil", "Indira", "Rakesh", "Maya", "Prakash", "Asha", "Arun",
    "Lata", "Vikas", "Rekha", "Ashok", "Suman", "Ravi", "Usha", "Mahesh"
]

LAST_NAMES = [
    "Sharma", "Patel", "Singh", "Kumar", "Gupta", "Agarwal", "Joshi", "Verma",
    "Reddy", "Nair", "Iyer", "Kapoor", "Malhotra", "Mehta", "Shah", "Rao",
    "Bhat", "Pillai", "Das", "Banerjee", "Chopra", "Saxena", "Tiwari", "Pandey",
    "Mishra", "Sinha", "Roy", "Khanna", "Dutta", "Sen", "Menon", "Krishnan",
    "Rajan", "Subramanian", "Murugan", "Selvam", "Natarajan", "Venkatesh", "Anand",
    "Sundaram", "Ramachandran", "Balaji", "Ganesh", "Murthy", "Prasad", "Naidu"
]

SPECIALIZATIONS = [
    "Technology", "Fashion", "Beauty", "Fitness", "Food", "Travel", 
    "Lifestyle", "Gaming", "Finance", "Education", "Entertainment",
    "Music", "Photography", "Art", "Business", "Health", "Parenting",
    "Pets", "Automotive", "Sports", "Comedy", "Dance", "DIY", "Cooking"
]

NICHES_BY_SPECIALIZATION = {
    "Technology": ["Tech Reviews", "Gadgets", "Software", "AI", "Startups", "Coding", "Mobile Apps", "Laptops"],
    "Fashion": ["Street Style", "Luxury", "Sustainable Fashion", "Men's Fashion", "Ethnic Wear", "Accessories", "Sarees"],
    "Beauty": ["Makeup", "Skincare", "Haircare", "Nail Art", "Natural Beauty", "Beauty Tips", "Cosmetics"],
    "Fitness": ["Gym", "Yoga", "CrossFit", "Running", "Home Workouts", "Nutrition", "Weight Loss", "Bodybuilding"],
    "Food": ["Restaurant Reviews", "Home Cooking", "Baking", "Street Food", "Vegan", "Keto", "South Indian", "North Indian"],
    "Travel": ["Budget Travel", "Luxury Travel", "Adventure", "Solo Travel", "Family Travel", "Hill Stations", "Beaches"],
    "Lifestyle": ["Minimalism", "Productivity", "Self-care", "Home Decor", "Wellness", "Daily Vlogs", "Life Hacks"],
    "Gaming": ["Mobile Gaming", "PC Gaming", "Console", "Esports", "Game Reviews", "PUBG", "Free Fire", "Valorant"],
    "Finance": ["Investing", "Crypto", "Personal Finance", "Stock Market", "Fintech", "Mutual Funds", "Tax Tips"],
    "Education": ["Science", "Math", "Languages", "Career Tips", "Study Tips", "UPSC", "JEE/NEET", "Competitive Exams"],
    "Entertainment": ["Movies", "TV Shows", "Bollywood", "Hollywood", "OTT Reviews", "Celebrity News", "Kollywood"],
    "Music": ["Singing", "Instruments", "Music Production", "Covers", "Original Music", "Carnatic", "Bollywood Songs"],
    "Photography": ["Portrait", "Landscape", "Street", "Product", "Wedding", "Wildlife", "Mobile Photography"],
    "Art": ["Digital Art", "Painting", "Sketching", "Calligraphy", "Crafts", "Mandala", "Traditional Art"],
    "Business": ["Entrepreneurship", "Marketing", "Leadership", "E-commerce", "Consulting", "Small Business", "Startups"],
    "Health": ["Mental Health", "Ayurveda", "Nutrition", "Medical Tips", "Wellness", "Diabetes", "Heart Health"],
    "Parenting": ["New Parents", "Toddlers", "Teen Parenting", "Education", "Activities", "Mom Life", "Dad Life"],
    "Pets": ["Dogs", "Cats", "Birds", "Fish", "Pet Care Tips", "Pet Training", "Pet Adoption"],
    "Automotive": ["Car Reviews", "Bikes", "EV", "Modifications", "Road Trips", "Two Wheelers", "Superbikes"],
    "Sports": ["Cricket", "Football", "Badminton", "Tennis", "Athletics", "Kabaddi", "Wrestling", "Hockey"],
    "Comedy": ["Stand-up", "Sketches", "Memes", "Satire", "Roasts", "Mimicry", "Pranks"],
    "Dance": ["Bollywood", "Classical", "Hip-hop", "Contemporary", "Folk", "Bharatanatyam", "Kuthu"],
    "DIY": ["Home Improvement", "Crafts", "Upcycling", "Woodworking", "Electronics", "Repair", "Decoration"],
    "Cooking": ["Quick Recipes", "Regional Cuisine", "Baking", "BBQ", "Meal Prep", "Tamil Cuisine", "Biryani"]
}

# Tamil Nadu cities
TAMILNADU_CITIES = [
    "Chennai", "Chennai", "Chennai", "Chennai", "Chennai",  # Higher weight for Chennai
    "Coimbatore", "Coimbatore", "Coimbatore",
    "Madurai", "Madurai", "Madurai",
    "Tiruchirappalli",
    "Salem", "Salem",
    "Tirunelveli",
    "Erode", "Erode",
    "Vellore", "Vellore",
    "Thoothukudi",
    "Thanjavur",
    "Dindigul",
    "Tiruppur", "Tiruppur", "Tiruppur",
    "Nagercoil",
    "Karur",
    "Cuddalore",
    "Kanchipuram",
    "Hosur",
    "Kumbakonam",
    "Tiruvannamalai",
    "Pollachi",
    "Rajapalayam",
    "Sivakasi",
    "Pudukkottai",
    "Nagapattinam",
    "Virudhunagar",
    "Ambur",
    "Vaniyambadi",
    "Arakkonam",
    "Villupuram",
    "Tiruvottiyur",
    "Avadi",
    "Tambaram",
    "Pallavaram",
    "Velachery",
    "Adyar",
    "Anna Nagar",
    "T. Nagar",
    "Mylapore",
    "Kodambakkam",
    "Nungambakkam",
    "Guindy",
    "Porur",
    "Ambattur",
    "Ooty",
    "Kodaikanal",
    "Chidambaram",
    "Mahabalipuram",
    "Pondicherry",
    "Kanyakumari"
]

BIOS = [
    "Passionate about sharing my journey in {spec}! Let's grow together 🚀",
    "Your go-to source for everything {spec}. DM for collaborations! 📩",
    "{spec} enthusiast | Creating content that inspires | 📍 Tamil Nadu",
    "Making {spec} accessible to everyone | Content Creator | Brand Ambassador",
    "Living my best {spec} life! Join me on this adventure 🌟",
    "Professional {spec} content creator | 5+ years experience | Let's connect!",
    "{spec} lover | Sharing tips, tricks & honest reviews",
    "From passion to profession - {spec} is my life! 💯",
    "Breaking myths about {spec} | Educational + Fun content",
    "Tamil Nadu's leading {spec} creator | Featured in top publications",
    "{spec} Creator | Helping brands reach their audience | 📧 DM for collabs",
    "Creating {spec} content since 2018 | 1M+ views | Let's work together",
    "Bringing you the best of {spec} from South India 🌴",
    "{spec} Expert | Former Brand Manager | Now Full-time Creator",
    "Daily {spec} tips and tricks | Building a community of learners"
]


def generate_followers():
    """Generate random follower counts with realistic distribution"""
    # 40% nano, 35% micro, 18% mid, 5% macro, 2% mega
    tier = random.choices(
        ['nano', 'micro', 'mid', 'macro', 'mega'],
        weights=[40, 35, 18, 5, 2]
    )[0]
    
    if tier == 'nano':
        return random.randint(1000, 9999)
    elif tier == 'micro':
        return random.randint(10000, 49999)
    elif tier == 'mid':
        return random.randint(50000, 499999)
    elif tier == 'macro':
        return random.randint(500000, 999999)
    else:
        return random.randint(1000000, 10000000)


def create_sample_influencers(count=500):
    """Create sample influencer accounts"""
    db = SessionLocal()
    
    try:
        created_count = 0
        used_emails = set()
        
        # Get existing emails to avoid duplicates
        existing_emails = {u.email for u in db.query(User.email).all()}
        used_emails.update(existing_emails)
        
        for i in range(count):
            # Generate unique name combination
            first_name = random.choice(FIRST_NAMES)
            last_name = random.choice(LAST_NAMES)
            full_name = f"{first_name} {last_name}"
            
            # Generate unique email
            base_email = f"{first_name.lower()}.{last_name.lower()}"
            email = f"{base_email}{random.randint(100, 9999)}@example.com"
            
            # Ensure email is unique
            attempts = 0
            while email in used_emails and attempts < 10:
                email = f"{first_name.lower()}{random.randint(1000, 99999)}@creator.com"
                attempts += 1
            
            if email in used_emails:
                continue
                
            used_emails.add(email)
            
            # Generate specialization and niches
            specialization = random.choice(SPECIALIZATIONS)
            available_niches = NICHES_BY_SPECIALIZATION.get(specialization, ["General"])
            niches = random.sample(available_niches, min(random.randint(2, 4), len(available_niches)))
            
            # Generate bio
            bio_template = random.choice(BIOS)
            bio = bio_template.format(spec=specialization)
            
            # Generate follower counts (70% have Instagram, 40% YouTube, 25% TikTok)
            instagram_followers = generate_followers() if random.random() < 0.90 else 0
            youtube_subscribers = generate_followers() if random.random() < 0.50 else 0
            tiktok_followers = generate_followers() if random.random() < 0.30 else 0
            
            # At least one platform should have followers
            if instagram_followers == 0 and youtube_subscribers == 0 and tiktok_followers == 0:
                instagram_followers = generate_followers()
            
            # Generate verification status (more followers = higher chance)
            max_followers = max(instagram_followers, youtube_subscribers, tiktok_followers)
            verification_chance = min(max_followers / 1000000, 0.3)  # Up to 30% chance
            has_verification_badge = random.random() < verification_chance
            
            # Generate campaign history (30% have completed campaigns)
            if random.random() < 0.30:
                campaigns_completed = random.randint(1, 100)
                average_rating = round(random.uniform(3.5, 5.0), 1)
            else:
                campaigns_completed = 0
                average_rating = 0.0
            
            # Generate handles
            handle_base = f"{first_name.lower()}{last_name.lower()}"[:12]
            handle_suffix = random.randint(1, 999)
            instagram_handle = f"{handle_base}{handle_suffix}" if instagram_followers > 0 else None
            youtube_handle = f"{handle_base}_yt" if youtube_subscribers > 0 else None
            tiktok_handle = f"{handle_base}_tt" if tiktok_followers > 0 else None
            
            # Location
            city = random.choice(TAMILNADU_CITIES)
            
            # Create user
            user = User(
                email=email,
                hashed_password=get_password_hash("Password123!"),
                full_name=full_name,
                phone=f"+91{random.randint(7000000000, 9999999999)}",
                role=UserRole.INFLUENCER,
                is_active=True,
                is_verified=random.random() > 0.1,  # 90% verified email
            )
            db.add(user)
            db.flush()  # Get user ID
            
            # Custom pricing (40% set custom prices, 60% rely on suggested)
            if random.random() < 0.40:
                ig_price = random.choice([500, 1000, 2000, 5000, 10000, 25000, 50000]) if instagram_followers > 0 else 0
                yt_price = random.choice([2000, 5000, 10000, 25000, 50000, 100000]) if youtube_subscribers > 0 else 0
                tt_price = random.choice([500, 1000, 2000, 5000, 10000]) if tiktok_followers > 0 else 0
            else:
                ig_price = 0
                yt_price = 0
                tt_price = 0
            
            # Create influencer profile
            profile = InfluencerProfile(
                user_id=user.id,
                bio=bio,
                specialization=specialization,
                niches=niches,
                portfolio_url=f"https://portfolio.{handle_base}.com" if random.random() > 0.6 else None,
                # Location
                city=city,
                state="Tamil Nadu",
                country="India",
                # Instagram
                instagram_handle=instagram_handle,
                instagram_followers=instagram_followers,
                instagram_verified=has_verification_badge and instagram_followers > 100000,
                # YouTube
                youtube_handle=youtube_handle,
                youtube_subscribers=youtube_subscribers,
                youtube_verified=has_verification_badge and youtube_subscribers > 100000,
                # TikTok
                tiktok_handle=tiktok_handle,
                tiktok_followers=tiktok_followers,
                tiktok_verified=has_verification_badge and tiktok_followers > 100000,
                # Pricing
                price_per_post_instagram=ig_price,
                price_per_video_youtube=yt_price,
                price_per_video_tiktok=tt_price,
                # Stats
                average_rating=average_rating,
                total_campaigns_completed=campaigns_completed,
                total_earnings=campaigns_completed * random.randint(5000, 50000) if campaigns_completed > 0 else 0,
                has_verification_badge=has_verification_badge,
                badges=["Rising Star"] if campaigns_completed > 10 else [],
            )
            db.add(profile)
            created_count += 1
            
            # Progress update every 50

            if created_count % 50 == 0:
                print(f"Created {created_count} influencers...")
                db.commit()  # Commit in batches
        
        db.commit()
        print(f"\n✅ Successfully created {created_count} sample influencers!")
        
        # Show stats
        total = db.query(InfluencerProfile).count()
        print(f"📊 Total influencers in database: {total}")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    create_sample_influencers(500)
