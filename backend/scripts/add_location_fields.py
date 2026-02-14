"""
Migration script to add location fields to influencer_profiles
"""
from app.core.database import engine
from sqlalchemy import text

def run_migration():
    with engine.connect() as conn:
        try:
            conn.execute(text('ALTER TABLE influencer_profiles ADD COLUMN city VARCHAR'))
            print('Added city column')
        except Exception as e:
            print(f'city column already exists or error: {e}')
        
        try:
            conn.execute(text('ALTER TABLE influencer_profiles ADD COLUMN state VARCHAR'))
            print('Added state column')
        except Exception as e:
            print(f'state column already exists or error: {e}')
        
        try:
            conn.execute(text("ALTER TABLE influencer_profiles ADD COLUMN country VARCHAR DEFAULT 'India'"))
            print('Added country column')
        except Exception as e:
            print(f'country column already exists or error: {e}')
        
        conn.commit()
        print('Migration complete!')

if __name__ == "__main__":
    run_migration()
