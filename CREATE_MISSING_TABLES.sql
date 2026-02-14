-- ============================================
-- COMPLETE DATABASE SETUP FOR PLEIDESS
-- Run this in MySQL Workbench or command line
-- ============================================

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS pleidess_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pleidess_db;

-- ============================================
-- MISSING TABLE 1: posting_proofs
-- ============================================
CREATE TABLE IF NOT EXISTS posting_proofs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    influencer_campaign_id INT NOT NULL,
    
    -- Proof Details
    platform VARCHAR(50),
    post_url VARCHAR(500) NOT NULL,
    screenshot_url VARCHAR(500),
    
    -- Content
    caption TEXT,
    posted_at TIMESTAMP NULL,
    
    -- Verification
    status VARCHAR(50) DEFAULT 'pending',
    verified_at TIMESTAMP NULL,
    verified_by INT,
    rejection_reason TEXT,
    
    -- Performance Metrics
    views INT DEFAULT 0,
    likes INT DEFAULT 0,
    comments INT DEFAULT 0,
    shares INT DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (influencer_campaign_id) REFERENCES influencer_campaigns(id) ON DELETE CASCADE,
    FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_influencer_campaign (influencer_campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- MISSING TABLE 2: campaign_analytics
-- ============================================
CREATE TABLE IF NOT EXISTS campaign_analytics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT NOT NULL UNIQUE,
    
    -- Reach & Engagement
    total_reach INT DEFAULT 0,
    total_impressions INT DEFAULT 0,
    total_engagement INT DEFAULT 0,
    
    -- Social Metrics
    total_likes INT DEFAULT 0,
    total_comments INT DEFAULT 0,
    total_shares INT DEFAULT 0,
    total_views INT DEFAULT 0,
    
    -- Calculated Metrics
    engagement_rate FLOAT DEFAULT 0.0,
    ctr FLOAT DEFAULT 0.0,
    roi FLOAT DEFAULT 0.0,
    
    -- Participant Stats
    total_applicants INT DEFAULT 0,
    accepted_influencers INT DEFAULT 0,
    completed_influencers INT DEFAULT 0,
    
    -- Timestamps
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    INDEX idx_campaign (campaign_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- MISSING TABLE 3: campaign_content
-- ============================================
CREATE TABLE IF NOT EXISTS campaign_content (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT NOT NULL,
    
    -- Content Details
    content_type VARCHAR(50),
    file_url VARCHAR(500),
    file_name VARCHAR(255),
    caption TEXT,
    hashtags TEXT,
    
    -- Metadata
    is_primary BOOLEAN DEFAULT FALSE,
    `order` INT DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    INDEX idx_campaign (campaign_id),
    INDEX idx_primary (is_primary)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- VERIFICATION
-- ============================================
SELECT 'SUCCESS: All 3 tables created!' AS Status;

-- List all tables
SHOW TABLES;
