-- ============================================
-- Pleiadess Influencer Platform - MySQL Schema
-- ============================================

-- Create database
CREATE DATABASE IF NOT EXISTS pleidess_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pleidess_db;

-- ============================================
-- Users Table
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    role ENUM('influencer', 'advertiser', 'admin') NOT NULL,
    
    -- Verification
    is_active BOOLEAN DEFAULT TRUE,
    is_verified BOOLEAN DEFAULT FALSE,
    verification_status ENUM('pending', 'verified', 'rejected') DEFAULT 'pending',
    kyc_document_url VARCHAR(500),
    business_license_url VARCHAR(500),
    gst_number VARCHAR(100),
    
    -- Preferences
    preferred_language VARCHAR(10) DEFAULT 'en',
    theme VARCHAR(20) DEFAULT 'light',
    
    -- 2FA
    two_fa_enabled BOOLEAN DEFAULT FALSE,
    two_fa_secret VARCHAR(255),
    two_fa_secret_temp VARCHAR(255),
    
    -- OAuth / Social Login
    oauth_provider VARCHAR(50),
    oauth_provider_id VARCHAR(255),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_verification_status (verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Influencer Profiles Table
-- ============================================
CREATE TABLE IF NOT EXISTS influencer_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    
    -- Profile Details
    bio TEXT,
    specialization VARCHAR(255),
    niches JSON,
    portfolio_url VARCHAR(500),
    
    -- Location
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    
    -- Instagram Stats
    instagram_handle VARCHAR(255),
    instagram_followers INT DEFAULT 0,
    instagram_engagement_rate FLOAT DEFAULT 0.0,
    instagram_verified BOOLEAN DEFAULT FALSE,
    
    -- YouTube Stats
    youtube_handle VARCHAR(255),
    youtube_subscribers INT DEFAULT 0,
    youtube_engagement_rate FLOAT DEFAULT 0.0,
    youtube_verified BOOLEAN DEFAULT FALSE,
    
    -- TikTok Stats
    tiktok_handle VARCHAR(255),
    tiktok_followers INT DEFAULT 0,
    tiktok_engagement_rate FLOAT DEFAULT 0.0,
    tiktok_verified BOOLEAN DEFAULT FALSE,
    
    -- Audience Demographics
    audience_gender_male FLOAT DEFAULT 50.0,
    audience_gender_female FLOAT DEFAULT 50.0,
    audience_age_18_24 FLOAT DEFAULT 40.0,
    audience_age_25_34 FLOAT DEFAULT 30.0,
    audience_age_35_plus FLOAT DEFAULT 30.0,
    
    -- Pricing
    price_per_post_instagram DECIMAL(10,2) DEFAULT 0.00,
    price_per_video_youtube DECIMAL(10,2) DEFAULT 0.00,
    price_per_video_tiktok DECIMAL(10,2) DEFAULT 0.00,
    
    -- Ratings & Stats
    average_rating FLOAT DEFAULT 0.0,
    total_campaigns_completed INT DEFAULT 0,
    total_earnings DECIMAL(12,2) DEFAULT 0.00,
    
    -- Badges
    has_verification_badge BOOLEAN DEFAULT FALSE,
    badges JSON,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_specialization (specialization),
    INDEX idx_location (city, state, country),
    INDEX idx_followers (instagram_followers, youtube_subscribers, tiktok_followers)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Advertiser Profiles Table
-- ============================================
CREATE TABLE IF NOT EXISTS advertiser_profiles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    
    -- Business Details
    company_name VARCHAR(255),
    industry VARCHAR(255),
    website VARCHAR(500),
    company_size VARCHAR(50),
    
    -- Ratings & Stats
    average_rating FLOAT DEFAULT 0.0,
    total_campaigns INT DEFAULT 0,
    total_spent DECIMAL(12,2) DEFAULT 0.00,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_industry (industry),
    INDEX idx_company_name (company_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Campaigns Table
-- ============================================
CREATE TABLE IF NOT EXISTS campaigns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    advertiser_id INT NOT NULL,
    
    -- Campaign Details
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    budget DECIMAL(12,2) NOT NULL,
    platform_fee DECIMAL(12,2) DEFAULT 0.00,
    
    -- Requirements
    target_platforms JSON,
    target_audience JSON,
    required_deliverables JSON,
    
    -- Media
    campaign_poster_url VARCHAR(500),
    campaign_video_url VARCHAR(500),
    brand_assets JSON,
    
    -- Status
    status ENUM('draft', 'active', 'paused', 'completed', 'cancelled') DEFAULT 'draft',
    
    -- Dates
    start_date DATE,
    end_date DATE,
    
    -- Stats
    total_applications INT DEFAULT 0,
    selected_influencers INT DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (advertiser_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_category (category),
    INDEX idx_dates (start_date, end_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Campaign Applications Table
-- ============================================
CREATE TABLE IF NOT EXISTS campaign_applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT NOT NULL,
    influencer_id INT NOT NULL,
    
    -- Application Details
    proposal TEXT,
    quoted_price DECIMAL(10,2),
    estimated_reach INT,
    
    -- Status
    status ENUM('pending', 'accepted', 'rejected', 'completed') DEFAULT 'pending',
    
    -- Timestamps
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    FOREIGN KEY (influencer_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_campaign_influencer (campaign_id, influencer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Influencer Campaigns (Assigned Campaigns)
-- ============================================
CREATE TABLE IF NOT EXISTS influencer_campaigns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT NOT NULL,
    influencer_id INT NOT NULL,
    
    -- Assignment Details
    agreed_price DECIMAL(10,2),
    deliverables JSON,
    
    -- Status
    status ENUM('assigned', 'in_progress', 'submitted', 'approved', 'rejected', 'completed') DEFAULT 'assigned',
    
    -- Submission
    submission_url VARCHAR(500),
    submission_notes TEXT,
    submitted_at TIMESTAMP NULL,
    
    -- Approval
    approved_at TIMESTAMP NULL,
    rejection_reason TEXT,
    
    -- Payment
    payment_status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    paid_at TIMESTAMP NULL,
    
    -- Timestamps
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    FOREIGN KEY (influencer_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_payment_status (payment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Reviews Table
-- ============================================
CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reviewer_id INT NOT NULL,
    reviewee_id INT NOT NULL,
    campaign_id INT,
    
    -- Review Details
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL,
    INDEX idx_reviewee (reviewee_id),
    INDEX idx_rating (rating)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Wallets Table
-- ============================================
CREATE TABLE IF NOT EXISTS wallets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    
    -- Balance
    balance DECIMAL(12,2) DEFAULT 0.00,
    pending_balance DECIMAL(12,2) DEFAULT 0.00,
    total_earned DECIMAL(12,2) DEFAULT 0.00,
    total_withdrawn DECIMAL(12,2) DEFAULT 0.00,
    
    -- Bank Details
    bank_name VARCHAR(255),
    account_number VARCHAR(100),
    ifsc_code VARCHAR(50),
    account_holder_name VARCHAR(255),
    
    -- UPI
    upi_id VARCHAR(255),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Transactions Table
-- ============================================
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    
    -- Transaction Details
    type ENUM('credit', 'debit', 'withdrawal', 'refund') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    description TEXT,
    reference_id VARCHAR(255),
    
    -- Status
    status ENUM('pending', 'completed', 'failed', 'cancelled') DEFAULT 'pending',
    
    -- Related Entities
    campaign_id INT,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE SET NULL,
    INDEX idx_wallet_type (wallet_id, type),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- KYC Documents Table
-- ============================================
CREATE TABLE IF NOT EXISTS kyc_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    
    -- Document Details
    document_type ENUM('aadhar', 'pan', 'passport', 'driving_license', 'business_license') NOT NULL,
    document_number VARCHAR(100),
    document_url VARCHAR(500) NOT NULL,
    
    -- Verification
    verification_status ENUM('pending', 'verified', 'rejected') DEFAULT 'pending',
    verified_at TIMESTAMP NULL,
    rejection_reason TEXT,
    
    -- Timestamps
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_status (user_id, verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Social Accounts Table
-- ============================================
CREATE TABLE IF NOT EXISTS social_accounts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    
    -- Platform Details
    platform ENUM('instagram', 'youtube', 'tiktok', 'twitter', 'facebook', 'linkedin') NOT NULL,
    handle VARCHAR(255) NOT NULL,
    profile_url VARCHAR(500),
    
    -- Metrics
    followers INT DEFAULT 0,
    engagement_rate FLOAT DEFAULT 0.0,
    
    -- Verification
    is_verified BOOLEAN DEFAULT FALSE,
    is_linked BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_synced_at TIMESTAMP NULL,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Notifications Table
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    
    -- Notification Details
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'success', 'warning', 'error') DEFAULT 'info',
    
    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP NULL,
    
    -- Link
    action_url VARCHAR(500),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_read (user_id, is_read),
    INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- Insert Default Admin User
-- ============================================
INSERT INTO users (email, hashed_password, full_name, role, is_active, is_verified, verification_status)
VALUES ('admin@pleidess.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIeWEHaSuu', 'Admin User', 'admin', TRUE, TRUE, 'verified')
ON DUPLICATE KEY UPDATE email=email;

-- Default password is: Admin@123

-- ============================================
-- End of Schema
-- ============================================
