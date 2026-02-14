// Type definitions for the application

export enum UserRole {
    INFLUENCER = 'influencer',
    ADVERTISER = 'advertiser',
    ADMIN = 'admin'
}

export enum VerificationStatus {
    PENDING = 'pending',
    VERIFIED = 'verified',
    REJECTED = 'rejected'
}

export interface User {
    id: number;
    email: string;
    full_name: string;
    phone?: string;
    role: UserRole;
    is_active: boolean;
    is_verified: boolean;
    verification_status: VerificationStatus;
    preferred_language: string;
    theme: string;
    created_at: string;
    updated_at?: string;
    last_login?: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterData {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
    role: UserRole;
    preferred_language?: string;
}

export interface AuthResponse {
    access_token: string;
    token_type: string;
    user: User;
}

export interface UserUpdate {
    full_name?: string;
    phone?: string;
    preferred_language?: string;
    theme?: string;
}

export interface InfluencerProfile {
    id: number;
    user_id: number;
    bio?: string;
    specialization?: string;
    niches?: string[];
    portfolio_url?: string;

    // Social Media
    instagram_handle?: string;
    instagram_followers?: number;
    instagram_verified?: boolean;

    youtube_handle?: string;
    youtube_subscribers?: number;
    youtube_verified?: boolean;

    tiktok_handle?: string;
    tiktok_followers?: number;
    tiktok_verified?: boolean;

    // Pricing
    price_per_post_instagram?: number;
    price_per_video_youtube?: number;
    price_per_video_tiktok?: number;

    // Stats
    average_rating?: number;
    total_campaigns_completed?: number;
    total_earnings?: number;
    has_verification_badge?: boolean;
    badges?: string[];

    created_at: string;
    updated_at?: string;
}

export interface AdvertiserProfile {
    id: number;
    user_id: number;
    company_name?: string;
    industry?: string;
    website?: string;
    company_size?: string;
    average_rating?: number;
    total_campaigns?: number;
    total_spent?: number;
    created_at: string;
    updated_at?: string;
}

export interface Campaign {
    id: number;
    advertiser_id: number;
    title: string;
    description: string;
    budget: number;
    timeline_start: string;
    timeline_end: string;
    status: string;
    created_at: string;
}

export interface ApiError {
    detail: string;
    status_code?: number;
}
