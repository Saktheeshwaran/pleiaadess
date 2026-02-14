import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { campaignService } from '../services/campaignService';
import { useAuthStore } from '../store/authStore';

import './InfluencerProfile.css';

interface InfluencerProfileData {
    id: number;
    user_id: number;
    full_name: string;
    is_verified: boolean;
    profile_image?: string;
    bio: string;
    specialization: string;
    niches: string[];
    portfolio_url: string;
    // Social Media
    instagram_handle: string;
    instagram_followers: number;
    instagram_verified: boolean;
    youtube_handle: string;
    youtube_subscribers: number;
    youtube_verified: boolean;
    tiktok_handle: string;
    tiktok_followers: number;
    tiktok_engagement_rate: number;
    tiktok_verified: boolean;
    instagram_engagement_rate: number;
    youtube_engagement_rate: number;
    total_followers: number;
    audience_gender: {
        male: number;
        female: number;
    };
    audience_age: {
        [key: string]: number;
    };
    // Pricing
    price_per_post_instagram: number;
    price_per_video_youtube: number;
    price_per_video_tiktok: number;
    // Stats
    average_rating: number;
    total_campaigns_completed: number;
    // Badges
    has_verification_badge: boolean;
    badges: string[];
    member_since: string;
}

const formatNumber = (num: number): string => {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
};

const formatPrice = (price: number): string => {
    return '₹' + price.toLocaleString('en-IN');
};

interface AssignedCampaign {
    id: number;
    campaign_id: number;
    campaign_title: string;
    status: string;
    created_at: string;
}

const InfluencerProfile = () => {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [profile, setProfile] = useState<InfluencerProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [assignedCampaigns, setAssignedCampaigns] = useState<AssignedCampaign[]>([]);
    const [loadingAssigned, setLoadingAssigned] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);

    useEffect(() => {
        if (id) {
            loadProfile(parseInt(id));
            // Only load assigned campaigns if viewing own profile
            if (user && (user.id === parseInt(id) || user.role === 'admin')) {
                loadAssignedCampaigns(parseInt(id));
            }
        }
    }, [id, user]);

    const loadProfile = async (userId: number) => {
        try {
            setLoading(true);
            setError(null);
            console.log(`Loading profile for user ${userId}...`);
            // Use public endpoint that doesn't require auth
            const response = await api.get(`/influencers/public/${userId}`);
            console.log('Profile loaded:', response);
            setProfile(response);
        } catch (err: any) {
            console.error('Failed to load profile:', err);
            console.error('Error response:', err.response?.data);

            // Detailed error messages
            if (err.response?.status === 404) {
                setError(`Influencer profile #${userId} not found. This influencer may not exist or has been removed.`);
            } else if (err.response?.status === 401) {
                setError('Please login to view this profile.');
            } else if (err.response?.status === 500) {
                setError('Server error. Please try again later or contact support.');
            } else if (err.message === 'Network Error') {
                setError('Connection failed. Please check if the backend is running.');
            } else {
                const errorDetail = err.response?.data?.detail || err.message || 'Unknown error';
                setError(`Failed to load profile: ${errorDetail}`);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = () => {
        if (id) {
            loadProfile(parseInt(id));
            loadAssignedCampaigns(parseInt(id));
        }
    };

    const loadAssignedCampaigns = async (influencerId: number) => {
        try {
            setLoadingAssigned(true);
            // Get campaigns where this influencer is assigned/invited
            const response = await api.get(`/influencers/${influencerId}/campaigns`);
            setAssignedCampaigns(response || []);
        } catch (error) {
            console.error('Failed to load assigned campaigns:', error);
            // Don't show error, just leave empty - user might not have permission
            setAssignedCampaigns([]);
        } finally {
            setLoadingAssigned(false);
        }
    };

    const loadCampaigns = async () => {
        try {
            const response = await campaignService.getCampaigns();
            setCampaigns(response.campaigns || []);
        } catch (error) {
            console.error('Failed to load campaigns:', error);
        }
    };

    const openAssignModal = () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            toast('Please login to assign this influencer', { icon: '🔐' });
            navigate('/login');
            return;
        }
        loadCampaigns();
        setShowAssignModal(true);
    };

    const assignToCampaign = async (campaignId: number, campaignTitle: string) => {
        if (!profile) return;
        try {
            // Use correct endpoint format: /campaigns/{campaign_id}/invite/{influencer_id}
            await api.post(`/campaigns/${campaignId}/invite/${profile.user_id}`);
            toast.success(`${profile.full_name} invited to "${campaignTitle}"!`);
            setShowAssignModal(false);
        } catch (error: any) {
            console.error('Failed to assign:', error);
            toast.error(error.response?.data?.detail || 'Failed to invite influencer');
        }
    };

    const copyProfileLink = () => {
        const url = window.location.href;
        navigator.clipboard.writeText(url);
        toast.success('Profile link copied to clipboard!');
    };

    const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            toast.error('Please select an image file');
            return;
        }

        // Validate file size (5MB max)
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image size must be less than 5MB');
            return;
        }

        try {
            setUploadingImage(true);
            const response = await api.uploadProfileImage(file);

            // Update profile with new image URL
            if (profile) {
                setProfile({ ...profile, profile_image: response.url });
            }

            toast.success('Profile image updated successfully!');
        } catch (error: any) {
            console.error('Failed to upload image:', error);
            toast.error(error.response?.data?.detail || 'Failed to upload image');
        } finally {
            setUploadingImage(false);
        }
    };

    if (loading) {
        return (
            <div className="profile-container">
                <div className="profile-loading">
                    <div className="spinner"></div>
                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    if (error || !profile) {
        return (
            <div className="profile-container">
                <div className="profile-error">
                    <span className="error-icon">😕</span>
                    <h2>{error || 'Profile not found'}</h2>
                    <p style={{ maxWidth: '600px', margin: '1rem auto', color: 'var(--text-secondary)' }}>
                        {error?.includes('not found') && (
                            <>
                                The influencer you're looking for doesn't exist in our database.
                                Try browsing our influencer directory to find verified creators.
                            </>
                        )}
                        {error?.includes('login') && (
                            <>
                                You need to be logged in to view this profile.
                            </>
                        )}
                        {error?.includes('Connection') && (
                            <>
                                Cannot connect to the server. Please ensure the backend is running on port 8000.
                            </>
                        )}
                    </p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
                        {user?.role === 'advertiser' && (
                            <button className="btn btn-primary" onClick={() => navigate('/influencer-search')}>
                                🔍 Browse Influencers
                            </button>
                        )}
                        {user?.role === 'influencer' && (
                            <button className="btn btn-primary" onClick={() => navigate('/social-accounts')}>
                                🔗 Link Social Account
                            </button>
                        )}
                        {error?.includes('login') && (
                            <button className="btn btn-outline" onClick={() => navigate('/login')}>
                                🔐 Login
                            </button>
                        )}
                        <button className="btn btn-outline" onClick={() => navigate(-1)}>
                            ← Go Back
                        </button>
                    </div>

                    {/* Debug info for developers */}
                    <details style={{ marginTop: '2rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--border-radius)', maxWidth: '600px', margin: '2rem auto 0' }}>
                        <summary style={{ cursor: 'pointer', fontWeight: '600', color: 'var(--text-secondary)' }}>
                            🔧 Debug Information
                        </summary>
                        <div style={{ marginTop: '1rem', fontSize: 'var(--font-size-sm)', fontFamily: 'monospace' }}>
                            <p><strong>Requested ID:</strong> {id}</p>
                            <p><strong>Error:</strong> {error}</p>
                            <p><strong>Backend URL:</strong> /influencers/public/{id}</p>
                            <p><strong>Suggestion:</strong> Check browser console (F12) for detailed error logs</p>
                        </div>
                    </details>
                </div>
            </div>
        );
    }

    return (
        <div className="profile-container">
            {/* Header */}
            <div className="profile-header">
                {/* Header with Logo */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.5rem',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--border-color)',
                    width: '100%'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
                        onClick={() => navigate('/')}>
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                        <span className="gradient-text" style={{ fontWeight: '700', fontSize: '1.25rem' }}>Pleiadess</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn-back" onClick={() => navigate(-1)}>
                            ← Back
                        </button>
                        <button className="btn-share" onClick={handleRefresh} title="Refresh data">
                            🔄
                        </button>
                        <button className="btn-share" onClick={copyProfileLink}>
                            🔗 Share Profile
                        </button>
                    </div>
                </div>
            </div>

            {/* Hero Section */}
            <div className="profile-hero">
                <div className="profile-avatar">
                    {profile.profile_image ? (
                        <img
                            src={`http://localhost:8000${profile.profile_image}`}
                            alt={profile.full_name}
                            className="profile-image"
                            onError={(e) => {
                                // Fallback to letter avatar if image fails to load
                                e.currentTarget.style.display = 'none';
                                const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                                if (placeholder) placeholder.style.display = 'flex';
                            }}
                        />
                    ) : null}
                    <div className="avatar-placeholder" style={{ display: profile.profile_image ? 'none' : 'flex' }}>
                        {profile.full_name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    {profile.has_verification_badge && (
                        <div className="verified-badge" title="Verified Creator">✓</div>
                    )}
                    {/* Upload button - only visible to profile owner */}
                    {user && user.id === profile.user_id && (
                        <label className="profile-image-upload" title="Upload profile picture">
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                disabled={uploadingImage}
                                style={{ display: 'none' }}
                            />
                            {uploadingImage ? '⏳' : '📷'}
                        </label>
                    )}
                </div>

                <div className="profile-title">
                    <h1>
                        {profile.full_name || 'Anonymous Creator'}
                        {profile.is_verified && <span className="verified-icon">✓</span>}
                    </h1>
                    <p className="specialization">{profile.specialization || 'Content Creator'}</p>

                    {profile.niches && profile.niches.length > 0 && (
                        <div className="niche-tags">
                            {profile.niches.map((niche, idx) => (
                                <span key={idx} className="niche-tag">{niche}</span>
                            ))}
                        </div>
                    )}
                </div>

                <div className="profile-stats-hero">
                    <div className="stat-box">
                        <span className="stat-value">{formatNumber(profile.total_followers)}</span>
                        <span className="stat-label">Total Followers</span>
                    </div>
                    <div className="stat-box">
                        <span className="stat-value">⭐ {profile.average_rating.toFixed(1)}</span>
                        <span className="stat-label">Rating</span>
                    </div>
                    <div className="stat-box">
                        <span className="stat-value">{profile.total_campaigns_completed}</span>
                        <span className="stat-label">Campaigns</span>
                    </div>
                </div>
            </div>

            {/* Bio Section */}
            {profile.bio && (
                <div className="profile-section">
                    <h2>📝 About</h2>
                    <p className="bio-text">{profile.bio}</p>
                </div>
            )}

            {/* Social Media Section */}
            <div className="profile-section">
                <h2>📱 Social Media</h2>
                <div className="social-grid">
                    {profile.instagram_handle && (
                        <div className="social-card instagram">
                            <div className="social-icon">📸</div>
                            <div className="social-info">
                                <span className="platform">Instagram</span>
                                <span className="handle">@{profile.instagram_handle}</span>
                                <div className="stats-row">
                                    <div className="stat-col">
                                        <span className="value">{formatNumber(profile.instagram_followers)}</span>
                                        <span className="label">Followers</span>
                                    </div>
                                    <div className="stat-col line"></div>
                                    <div className="stat-col">
                                        <span className="value">{profile.instagram_engagement_rate?.toFixed(1)}%</span>
                                        <span className="label">Eng. Rate</span>
                                    </div>
                                </div>
                            </div>
                            <a href={`https://instagram.com/${profile.instagram_handle}`} target="_blank" rel="noopener noreferrer" className="btn-visit">
                                Visit →
                            </a>
                        </div>
                    )}

                    {profile.youtube_handle && (
                        <div className="social-card youtube">
                            <div className="social-icon">🎬</div>
                            <div className="social-info">
                                <span className="platform">YouTube</span>
                                <span className="handle">{profile.youtube_handle}</span>
                                <div className="stats-row">
                                    <div className="stat-col">
                                        <span className="value">{formatNumber(profile.youtube_subscribers)}</span>
                                        <span className="label">Subscribers</span>
                                    </div>
                                    <div className="stat-col line"></div>
                                    <div className="stat-col">
                                        <span className="value">{profile.youtube_engagement_rate?.toFixed(1)}%</span>
                                        <span className="label">Eng. Rate</span>
                                    </div>
                                </div>
                            </div>
                            <a href={`https://youtube.com/@${profile.youtube_handle}`} target="_blank" rel="noopener noreferrer" className="btn-visit">
                                Visit →
                            </a>
                        </div>
                    )}

                    {profile.tiktok_handle && (
                        <div className="social-card tiktok">
                            <div className="social-icon">🎵</div>
                            <div className="social-info">
                                <span className="platform">TikTok</span>
                                <span className="handle">@{profile.tiktok_handle}</span>
                                <div className="stats-row">
                                    <div className="stat-col">
                                        <span className="value">{formatNumber(profile.tiktok_followers)}</span>
                                        <span className="label">Followers</span>
                                    </div>
                                    <div className="stat-col line"></div>
                                    <div className="stat-col">
                                        <span className="value">{profile.tiktok_engagement_rate?.toFixed(1)}%</span>
                                        <span className="label">Eng. Rate</span>
                                    </div>
                                </div>
                            </div>
                            <a href={`https://tiktok.com/@${profile.tiktok_handle}`} target="_blank" rel="noopener noreferrer" className="btn-visit">
                                Visit →
                            </a>
                        </div>
                    )}
                </div>
            </div>

            <div className="profile-section">
                <h3>📊 Audience Demographics</h3>
                <div className="demo-container">
                    <div className="demo-group">
                        <h4>Gender Distribution</h4>
                        <div className="gender-bars">
                            <div className="gender-item">
                                <div className="gender-header">
                                    <span>♂ Male</span>
                                    <span>{profile.audience_gender?.male?.toFixed(1)}%</span>
                                </div>
                                <div className="progress-bar">
                                    <div className="progress male" style={{ width: `${profile.audience_gender?.male}%` }}></div>
                                </div>
                            </div>
                            <div className="gender-item">
                                <div className="gender-header">
                                    <span>♀ Female</span>
                                    <span>{profile.audience_gender?.female?.toFixed(1)}%</span>
                                </div>
                                <div className="progress-bar">
                                    <div className="progress female" style={{ width: `${profile.audience_gender?.female}%` }}></div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="demo-group">
                        <h4>Age Distribution</h4>
                        <div className="age-distribution">
                            {Object.entries(profile.audience_age || {}).map(([age, percent]) => (
                                <div key={age} className="age-item">
                                    <div className="age-bar-wrapper">
                                        <div className="age-bar" style={{ height: `${percent}%` }}>
                                            <span className="age-val">{percent.toFixed(0)}%</span>
                                        </div>
                                    </div>
                                    <span className="age-label">{age}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            {!profile.instagram_handle && !profile.youtube_handle && !profile.tiktok_handle && (
                <p className="no-social">No social media accounts linked yet.</p>
            )}


            {/* Pricing Section */}
            <div className="profile-section">
                <h2>💰 Collaboration Rates</h2>
                <div className="pricing-grid">
                    {profile.instagram_handle && profile.price_per_post_instagram > 0 && (
                        <div className="price-card">
                            <span className="price-icon">📸</span>
                            <span className="price-type">Instagram Post</span>
                            <span className="price-value">{formatPrice(profile.price_per_post_instagram)}</span>
                        </div>
                    )}

                    {profile.youtube_handle && profile.price_per_video_youtube > 0 && (
                        <div className="price-card">
                            <span className="price-icon">🎬</span>
                            <span className="price-type">YouTube Video</span>
                            <span className="price-value">{formatPrice(profile.price_per_video_youtube)}</span>
                        </div>
                    )}

                    {profile.tiktok_handle && profile.price_per_video_tiktok > 0 && (
                        <div className="price-card">
                            <span className="price-icon">🎵</span>
                            <span className="price-type">TikTok Video</span>
                            <span className="price-value">{formatPrice(profile.price_per_video_tiktok)}</span>
                        </div>
                    )}

                    {!profile.price_per_post_instagram && !profile.price_per_video_youtube && !profile.price_per_video_tiktok && (
                        <p className="no-pricing">Contact for pricing details.</p>
                    )}
                </div>
            </div>

            {/* Assigned Campaigns Section - Only visible to profile owner or admin */}
            {assignedCampaigns.length > 0 && user && (user.id === profile.user_id || user.role === 'admin') && (
                <div className="profile-section">
                    <h2>🎯 My Assigned Campaigns</h2>
                    <div className="assigned-campaigns-grid">
                        {assignedCampaigns.map((camp) => (
                            <div
                                key={camp.id}
                                className={`assigned-campaign-card status-${camp.status}`}
                            >
                                <div className="assigned-campaign-header">
                                    <a
                                        href={`/campaign/${camp.campaign_id}`}
                                        className="campaign-link"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            navigate(`/campaign/${camp.campaign_id}`);
                                        }}
                                    >
                                        {camp.campaign_title}
                                    </a>
                                    <span className={`assignment-status ${camp.status}`}>
                                        {camp.status}
                                    </span>
                                </div>
                                <div className="assigned-campaign-meta">
                                    <span>📅 Assigned: {new Date(camp.created_at).toLocaleDateString()}</span>
                                </div>
                                <div className="campaign-actions-row">
                                    <button
                                        className="btn btn-outline btn-xs"
                                        onClick={() => navigate(`/campaign/${camp.campaign_id}`)}
                                    >
                                        👁️ View Details
                                    </button>
                                    <button
                                        className="btn btn-primary btn-xs"
                                        onClick={() => navigate('/my-campaigns')}
                                    >
                                        📊 All Campaigns
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Badges Section */}
            {profile.badges && profile.badges.length > 0 && (
                <div className="profile-section">
                    <h2>🏆 Achievements</h2>
                    <div className="badges-grid">
                        {profile.badges.map((badge, idx) => (
                            <div key={idx} className="badge-item">
                                <span className="badge-icon">🎖️</span>
                                <span className="badge-name">{badge}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Portfolio Section */}
            {profile.portfolio_url && (
                <div className="profile-section">
                    <h2>🎨 Portfolio</h2>
                    <a
                        href={profile.portfolio_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="portfolio-link"
                    >
                        🔗 View Portfolio →
                    </a>
                </div>
            )}

            {/* Member Since */}
            <div className="profile-footer">
                <p className="member-since">
                    🗓️ Member since {profile.member_since ? new Date(profile.member_since).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long'
                    }) : 'Unknown'}
                </p>
            </div>

            {/* Assign to Campaign CTA - Only for Advertisers */}
            {user && user.role === 'advertiser' && (
                <div className="profile-cta">
                    <button className="btn btn-primary btn-lg" onClick={openAssignModal}>
                        🎯 Assign to Campaign
                    </button>
                </div>
            )}

            {/* Assignment Modal */}
            {showAssignModal && (
                <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>🎯 Assign to Campaign</h2>
                            <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
                        </div>

                        <div className="modal-body">
                            <p className="modal-subtitle">
                                Select a campaign to invite <strong>{profile.full_name}</strong>
                            </p>

                            {campaigns.length === 0 ? (
                                <div className="empty-campaigns">
                                    <p>📋 No active campaigns found</p>
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => navigate('/create-campaign')}
                                    >
                                        ➕ Create Campaign
                                    </button>
                                </div>
                            ) : (
                                <div className="campaigns-list">
                                    {campaigns.map((campaign) => (
                                        <div
                                            key={campaign.id}
                                            className="campaign-option"
                                            onClick={() => assignToCampaign(campaign.id, campaign.title)}
                                        >
                                            <div className="campaign-option-info">
                                                <strong>{campaign.title}</strong>
                                                <span className="campaign-budget">
                                                    💰 {formatPrice(campaign.budget)}
                                                </span>
                                            </div>
                                            <span className="campaign-arrow">→</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InfluencerProfile;
