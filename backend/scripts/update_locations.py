"""
Update all sample influencers with Tamil Nadu locations
"""
import random
from app.core.database import SessionLocal
from app.models.user import InfluencerProfile

# Tamil Nadu cities and towns
TAMILNADU_CITIES = [
    "Chennai",
    "Coimbatore", 
    "Madurai",
    "Tiruchirappalli",
    "Salem",
    "Tirunelveli",
    "Erode",
    "Vellore",
    "Thoothukudi",
    "Thanjavur",
    "Dindigul",
    "Tiruppur",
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
    "Tirupur",
    "Ooty",
    "Kodaikanal",
    "Chidambaram",
    "Mahabalipuram",
    "Pondicherry",  # Close to TN
    "Kanyakumari"
]


def update_influencer_locations():
    """Update all influencer profiles with Tamil Nadu locations"""
    db = SessionLocal()
    
    try:
        # Get all influencer profiles
        profiles = db.query(InfluencerProfile).all()
        
        updated_count = 0
        for profile in profiles:
            city = random.choice(TAMILNADU_CITIES)
            profile.city = city
            profile.state = "Tamil Nadu"
            profile.country = "India"
            updated_count += 1
            print(f"Updated profile {profile.id}: {city}, Tamil Nadu")
        
        db.commit()
        print(f"\n✅ Updated {updated_count} influencer profiles with Tamil Nadu locations!")
        
        # Show distribution
        print("\n=== Location Distribution ===")
        from collections import Counter
        cities = [p.city for p in profiles]
        city_counts = Counter(cities)
        for city, count in city_counts.most_common(10):
            print(f"  {city}: {count} influencers")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    update_influencer_locations()
