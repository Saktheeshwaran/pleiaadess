"""
Migration script to add engagement and demographic fields to influencer_profiles
"""
import sqlite3
import os

def migrate():
    db_path = "miai.db"
    
    # Check if we are in the backend directory
    if not os.path.exists(db_path) and os.path.exists("backend/sql_app.db"):
        db_path = "backend/sql_app.db"
    
    print(f"Migrating database at: {os.path.abspath(db_path)}")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Add Engagement Rate columns
        columns_to_add = [
            ("instagram_engagement_rate", "FLOAT DEFAULT 0.0"),
            ("youtube_engagement_rate", "FLOAT DEFAULT 0.0"),
            ("tiktok_engagement_rate", "FLOAT DEFAULT 0.0"),
            ("audience_gender_male", "FLOAT DEFAULT 50.0"),
            ("audience_gender_female", "FLOAT DEFAULT 50.0"),
            ("audience_age_18_24", "FLOAT DEFAULT 40.0"),
            ("audience_age_25_34", "FLOAT DEFAULT 30.0"),
            ("audience_age_35_plus", "FLOAT DEFAULT 30.0")
        ]
        
        for col_name, col_def in columns_to_add:
            try:
                cursor.execute(f"ALTER TABLE influencer_profiles ADD COLUMN {col_name} {col_def}")
                print(f"Added column: {col_name}")
            except sqlite3.OperationalError as e:
                if "duplicate column name" in str(e).lower():
                    print(f"Column {col_name} already exists, skipping.")
                else:
                    raise e
        
        conn.commit()
        print("✅ Migration completed successfully!")
        
    except Exception as e:
        print(f"❌ Migration failed: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    migrate()
