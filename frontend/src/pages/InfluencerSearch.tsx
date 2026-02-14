import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { campaignService, Campaign } from '../services/campaignService';
import { useAuthStore } from '../store/authStore';

import './InfluencerSearch.css';
// Fixed: 2025-12-27 14:33 - All niches now use getNichesArray helper

interface Influencer {
    id: number;
    user_id: number;
    full_name: string;  // Influencer's actual name
    email?: string;
    profile_image?: string;  // Profile picture URL
    bio: string;
    specialization: string;
    niches: string[];
    portfolio_url: string;
    // Location
    city: string;
    state: string;
    country: string;
    // Social
    instagram_handle: string;
    instagram_followers: number;
    instagram_engagement_rate: number;
    instagram_verified: boolean;
    youtube_handle: string;
    youtube_subscribers: number;
    youtube_engagement_rate: number;
    youtube_verified: boolean;
    tiktok_handle: string;
    tiktok_followers: number;
    tiktok_engagement_rate: number;
    tiktok_verified: boolean;
    audience_gender: {
        male: number;
        female: number;
    };
    audience_age: {
        [key: string]: number;
    };
    price_per_post_instagram: number;
    price_per_video_youtube: number;
    price_per_video_tiktok: number;
    average_rating: number;
    total_campaigns_completed: number;
    has_verification_badge: boolean;
}

const InfluencerSearch = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [influencers, setInfluencers] = useState<Influencer[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [cityFilter, setCityFilter] = useState('');
    const [minFollowers, setMinFollowers] = useState('');
    const [minEngagement, setMinEngagement] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [verifiedOnly, setVerifiedOnly] = useState(false);
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [campaigns, setCampaigns] = useState<any[]>([]);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedInfluencer, setSelectedInfluencer] = useState<Influencer | null>(null);

    useEffect(() => {
        searchInfluencers();
        loadCampaigns();
    }, []);

    const searchInfluencers = async () => {
        try {
            setLoading(true);
            const params: any = {};

            if (searchQuery) params.specialization = searchQuery;
            if (cityFilter) params.city = cityFilter;
            if (minFollowers) params.min_followers = parseInt(minFollowers);
            if (minEngagement) params.min_engagement = parseFloat(minEngagement);
            if (maxPrice) params.max_price = parseFloat(maxPrice);
            if (verifiedOnly) params.verified_only = true;

            console.log('Searching with params:', params);
            const response = await api.searchInfluencers(params);
            console.log('Search response:', response);
            setInfluencers(response || []);
        } catch (error: any) {
            console.error('Search error:', error);
            toast.error('Failed to search influencers');
            setInfluencers([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        searchInfluencers();
    };

    const formatPrice = (price: number) => {
        if (!price) return '₹0';
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(price);
    };

    const formatFollowers = (count: number) => {
        if (!count) return '0';
        if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
        if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
        return count.toString();
    };

    const getTotalFollowers = (influencer: Influencer) => {
        return (influencer.instagram_followers || 0) +
            (influencer.youtube_subscribers || 0) +
            (influencer.tiktok_followers || 0);
    };

    const getMinPrice = (influencer: Influencer) => {
        const prices = [
            influencer.price_per_post_instagram,
            influencer.price_per_video_youtube,
            influencer.price_per_video_tiktok
        ].filter(p => p > 0);
        return prices.length > 0 ? Math.min(...prices) : 0;
    };

    const viewProfile = (userId: number) => {
        navigate(`/influencer/${userId}`);
    };

    const loadCampaigns = async () => {
        try {
            console.log('Attempting to load campaigns...');
            // Use campaignService which properly types the response
            const response = await campaignService.getCampaigns();
            console.log('Full campaigns response:', response);

            // response has structure { campaigns: [], total, page, page_size, has_more }
            const allCampaigns = response?.campaigns || [];
            console.log('Campaigns array:', allCampaigns);
            console.log('Campaigns count:', allCampaigns.length);

            if (allCampaigns.length > 0) {
                setCampaigns(allCampaigns);
            } else {
                console.log('No campaigns found in response');
                setCampaigns([]);
            }
        } catch (error: any) {
            console.error('Failed to load campaigns:', error);
            console.error('Error response:', error.response?.data);
            console.error('Error status:', error.response?.status);
            // If API fails, don't show error toast - they might just not have campaigns
            setCampaigns([]);
        }
    };

    const contactInfluencer = (userId: number) => {
        toast.success('Contact feature coming soon!');
    };

    const openAssignModal = (influencer: Influencer) => {
        setSelectedInfluencer(influencer);
        loadCampaigns();  // Load campaigns when opening modal
        setShowAssignModal(true);
    };

    const assignToCampaign = async (campaignId: number) => {
        if (!selectedInfluencer) return;

        try {
            // First check if there's an invite endpoint, otherwise use create invitation
            await api.post(`/campaigns/${campaignId}/invite/${selectedInfluencer.user_id}`);
            toast.success('Influencer invited to campaign!');
            setShowAssignModal(false);
            setSelectedInfluencer(null);
        } catch (error: any) {
            console.error('Assignment error:', error);
            toast.error(error.response?.data?.detail || 'Failed to assign influencer');
        }
    };

    const getBestEngagement = (influencer: Influencer) => {
        return Math.max(
            influencer.instagram_engagement_rate || 0,
            influencer.youtube_engagement_rate || 0,
            influencer.tiktok_engagement_rate || 0
        );
    };

    // Helper function to safely convert niches to array format
    const getNichesArray = (niches: any): string[] => {
        if (!niches) return [];
        if (Array.isArray(niches)) return niches;
        if (typeof niches === 'string') {
            try {
                // Try parsing as JSON first
                const parsed = JSON.parse(niches);
                return Array.isArray(parsed) ? parsed : [niches];
            } catch {
                // If not JSON, treat as comma-separated string
                return niches.split(',').map(n => n.trim()).filter(n => n);
            }
        }
        return [];
    };

    return (
        <div className="search-container">
            <div className="search-header">
                {/* Header with Logo */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.5rem',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--border-color)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
                        onClick={() => navigate('/')}>
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                        <span className="gradient-text" style={{ fontWeight: '700', fontSize: '1.25rem' }}>Pleiadess</span>
                    </div>
                    <button className="btn-back" onClick={() => navigate(-1)}>
                        ← Back
                    </button>
                </div>
                <h1>🔍 {t('findInfluencers') || 'Find Influencers'}</h1>
                <p className="search-subtitle">
                    {t('searchSubtitle') || 'Discover the perfect influencers for your campaign'}
                </p>
            </div>

            {/* Search Filters */}
            <div className="search-filters-card">
                <form onSubmit={handleSearch}>
                    <div className="filters-row">
                        <div className="form-group flex-1">
                            <input
                                type="text"
                                className="input search-input"
                                placeholder={t('searchPlaceholder') || 'Search by specialization (Tech, Fashion, Lifestyle...)'}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="filters-grid">
                        <div className="form-group">
                            <label className="input-label">📍 City</label>
                            <input
                                type="text"
                                className="input"
                                placeholder="e.g., Chennai, Coimbatore..."
                                value={cityFilter}
                                onChange={(e) => setCityFilter(e.target.value)}
                            />
                        </div>

                        <div className="form-group">
                            <label className="input-label">{t('minFollowers') || 'Min Followers'}</label>
                            <input
                                type="number"
                                className="input"
                                placeholder="e.g., 1000"
                                value={minFollowers}
                                onChange={(e) => setMinFollowers(e.target.value)}
                                min="0"
                            />
                        </div>

                        <div className="form-group">
                            <label className="input-label">{t('maxPrice') || 'Max Price (₹)'}</label>
                            <input
                                type="number"
                                className="input"
                                placeholder="e.g., 10000"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                                min="0"
                            />
                        </div>

                        <div className="form-group">
                            <label className="input-label">📈 Min Engagement (%)</label>
                            <input
                                type="number"
                                className="input"
                                placeholder="e.g., 2"
                                value={minEngagement}
                                onChange={(e) => setMinEngagement(e.target.value)}
                                min="0"
                                step="0.1"
                            />
                        </div>

                        <div className="form-group" style={{ alignSelf: 'center' }}>
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    checked={verifiedOnly}
                                    onChange={(e) => setVerifiedOnly(e.target.checked)}
                                />
                                {t('verifiedOnly') || 'Verified Only'} ✓
                            </label>
                        </div>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                        {loading ? (
                            <>
                                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                                {t('searching') || 'Searching...'}
                            </>
                        ) : (
                            <>🔍 {t('search') || 'Search Influencers'}</>
                        )}
                    </button>
                </form>
            </div>

            {/* Results */}
            <div className="results-section">
                <div className="results-header">
                    <h2>{t('searchResults') || 'Influencers'} ({influencers.length})</h2>

                    {/* View Toggle */}
                    <div className="view-toggle">
                        <button
                            className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                            onClick={() => setViewMode('grid')}
                            title="Grid View"
                        >
                            ⊞ Grid
                        </button>
                        <button
                            className={`toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                            onClick={() => setViewMode('table')}
                            title="Table View"
                        >
                            ☰ Table
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="loading-state">
                        <div className="spinner"></div>
                        <p>{t('searching') || 'Searching for influencers...'}</p>
                    </div>
                ) : influencers.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">🔍</div>
                        <p>{t('noResults') || 'No influencers found'}</p>
                        <p className="empty-hint">{t('tryDifferentFilters') || 'Try adjusting your search filters'}</p>
                    </div>
                ) : viewMode === 'table' ? (
                    /* TABLE VIEW */
                    <div className="influencers-table-wrapper">
                        <table className="influencers-table">
                            <thead>
                                <tr>
                                    <th>Influencer</th>
                                    <th>Location</th>
                                    <th>Followers</th>
                                    <th>Engagement</th>
                                    <th>Rating</th>
                                    <th>Price From</th>
                                    <th>Demographics</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {influencers.map((influencer) => (
                                    <tr key={influencer.id} className="influencer-row">
                                        <td>
                                            <div className="table-influencer-info">
                                                <div className="table-avatar">
                                                    {influencer.profile_image ? (
                                                        <img
                                                            src={`http://localhost:8000${influencer.profile_image}`}
                                                            alt={influencer.full_name}
                                                            style={{
                                                                width: '100%',
                                                                height: '100%',
                                                                objectFit: 'cover',
                                                                borderRadius: '50%'
                                                            }}
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                                const parent = e.currentTarget.parentElement;
                                                                if (parent) parent.textContent = influencer.full_name?.charAt(0).toUpperCase() || '?';
                                                            }}
                                                        />
                                                    ) : (
                                                        influencer.full_name?.charAt(0).toUpperCase() || '?'
                                                    )}
                                                </div>
                                                <div className="table-name-container">
                                                    <a
                                                        href={`/influencer/${influencer.user_id}`}
                                                        className="table-name-link"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            viewProfile(influencer.user_id);
                                                        }}
                                                    >
                                                        {influencer.full_name || 'Anonymous Creator'}
                                                        {influencer.has_verification_badge && (
                                                            <span className="verified-badge">✓</span>
                                                        )}
                                                    </a>
                                                    <div className="table-niches">
                                                        {influencer.specialization} • {getNichesArray(influencer.niches).slice(0, 2).join(', ')}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="table-location">
                                                📍 {influencer.city || 'India'}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="table-followers">
                                                <span className="follower-count">{formatFollowers(getTotalFollowers(influencer))}</span>
                                                <div className="follower-breakdown">
                                                    {influencer.instagram_followers > 0 && <span>📸 {formatFollowers(influencer.instagram_followers)}</span>}
                                                    {influencer.youtube_subscribers > 0 && <span>🎬 {formatFollowers(influencer.youtube_subscribers)}</span>}
                                                    {influencer.tiktok_followers > 0 && <span>🎵 {formatFollowers(influencer.tiktok_followers)}</span>}
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="table-engagement">
                                                📈 {getBestEngagement(influencer).toFixed(1)}%
                                            </span>
                                        </td>
                                        <td>
                                            <span className="table-rating">
                                                ⭐ {(influencer.average_rating || 0).toFixed(1)}
                                                <span className="campaigns-count">({influencer.total_campaigns_completed || 0})</span>
                                            </span>
                                        </td>
                                        <td>
                                            <span className="table-price">
                                                {formatPrice(getMinPrice(influencer))}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="table-demographics">
                                                <span className="demo-gender">
                                                    ♂ {influencer.audience_gender?.male?.toFixed(0)}% | ♀ {influencer.audience_gender?.female?.toFixed(0)}%
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                                <a
                                                    href={`/influencer/${influencer.user_id}`}
                                                    className="btn btn-primary btn-sm table-action-btn"
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        viewProfile(influencer.user_id);
                                                    }}
                                                >
                                                    View Details →
                                                </a>
                                                {user?.role === 'advertiser' && (
                                                    <button
                                                        className="btn btn-success btn-sm"
                                                        onClick={() => openAssignModal(influencer)}
                                                        title="Assign to Campaign"
                                                    >
                                                        🎯 Assign
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    /* GRID VIEW */
                    <div className="influencers-grid">
                        {influencers.map((influencer) => (
                            <div key={influencer.id} className="influencer-card">
                                <div className="influencer-header">
                                    <div className="influencer-avatar">
                                        {influencer.profile_image ? (
                                            <img
                                                src={`http://localhost:8000${influencer.profile_image}`}
                                                alt={influencer.full_name}
                                                style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover',
                                                    borderRadius: '50%'
                                                }}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    const parent = e.currentTarget.parentElement;
                                                    if (parent) parent.textContent = influencer.full_name?.charAt(0).toUpperCase() || '?';
                                                }}
                                            />
                                        ) : (
                                            influencer.full_name?.charAt(0).toUpperCase() || '?'
                                        )}
                                    </div>
                                    <div className="influencer-info">
                                        <h3>
                                            {influencer.full_name || 'Anonymous Creator'}
                                            {influencer.has_verification_badge && (
                                                <span className="verified-icon" title="Verified">✓</span>
                                            )}
                                        </h3>
                                        <span className="influencer-specialization">
                                            {influencer.specialization || 'Content Creator'}
                                        </span>
                                        <span className="influencer-rating">
                                            ⭐ {(influencer.average_rating || 0).toFixed(1)}
                                            ({influencer.total_campaigns_completed || 0} campaigns)
                                        </span>
                                        {influencer.city && (
                                            <span className="influencer-location">
                                                📍 {influencer.city}, {influencer.state || 'India'}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {influencer.bio && (
                                    <p className="influencer-bio">
                                        {influencer.bio.length > 100
                                            ? influencer.bio.substring(0, 100) + '...'
                                            : influencer.bio}
                                    </p>
                                )}

                                {(() => {
                                    const nichesArray = getNichesArray(influencer.niches);
                                    return nichesArray.length > 0 && (
                                        <div className="influencer-niches">
                                            {nichesArray.slice(0, 3).map((niche, idx) => (
                                                <span key={idx} className="niche-tag">{niche}</span>
                                            ))}
                                            {nichesArray.length > 3 && (
                                                <span className="niche-more">+{nichesArray.length - 3}</span>
                                            )}
                                        </div>
                                    );
                                })()}

                                <div className="influencer-social">
                                    {influencer.instagram_handle && (
                                        <div className="social-item instagram">
                                            <span className="social-icon">📸</span>
                                            <span className="social-count">{formatFollowers(influencer.instagram_followers)}</span>
                                        </div>
                                    )}
                                    {influencer.youtube_handle && (
                                        <div className="social-item youtube">
                                            <span className="social-icon">🎬</span>
                                            <span className="social-count">{formatFollowers(influencer.youtube_subscribers)}</span>
                                        </div>
                                    )}
                                    {influencer.tiktok_handle && (
                                        <div className="social-item tiktok">
                                            <span className="social-icon">🎵</span>
                                            <span className="social-count">{formatFollowers(influencer.tiktok_followers)}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="influencer-stats">
                                    <div className="stat-item">
                                        <span className="stat-label">Reach</span>
                                        <span className="stat-value">{formatFollowers(getTotalFollowers(influencer))}</span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">Eng. Rate</span>
                                        <span className="stat-value" style={{ color: 'var(--success)' }}>
                                            {getBestEngagement(influencer).toFixed(1)}%
                                        </span>
                                    </div>
                                    <div className="stat-item">
                                        <span className="stat-label">Price from</span>
                                        <span className="stat-value">{formatPrice(getMinPrice(influencer))}</span>
                                    </div>
                                </div>

                                <div className="influencer-demo">
                                    <div className="demo-bar" title={`Male: ${influencer.audience_gender?.male}%, Female: ${influencer.audience_gender?.female}%`}>
                                        <div className="demo-male" style={{ width: `${influencer.audience_gender?.male}%` }}></div>
                                        <div className="demo-female" style={{ width: `${influencer.audience_gender?.female}%` }}></div>
                                    </div>
                                    <div className="demo-labels">
                                        <span>♂ {influencer.audience_gender?.male?.toFixed(0)}%</span>
                                        <span>♀ {influencer.audience_gender?.female?.toFixed(0)}%</span>
                                    </div>

                                    {/* Age Demographics */}
                                    {influencer.audience_age && Object.keys(influencer.audience_age).length > 0 && (
                                        <div className="age-demo">
                                            <span className="age-label">📊 Age:</span>
                                            <div className="age-bars">
                                                {Object.entries(influencer.audience_age)
                                                    .sort(([a], [b]) => a.localeCompare(b))
                                                    .slice(0, 4)
                                                    .map(([ageGroup, percent]) => (
                                                        <div key={ageGroup} className="age-bar-item" title={`${ageGroup}: ${percent}%`}>
                                                            <div className="age-bar-fill" style={{ height: `${Math.min(percent as number, 100)}%` }}></div>
                                                            <span className="age-bar-label">{ageGroup.split('-')[0]}</span>
                                                        </div>
                                                    ))}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="influencer-actions">
                                    <button
                                        className="btn btn-primary btn-sm"
                                        onClick={() => viewProfile(influencer.user_id)}
                                    >
                                        👁️ View Profile
                                    </button>
                                    {user?.role === 'advertiser' && (
                                        <button
                                            className="btn btn-success btn-sm"
                                            onClick={() => openAssignModal(influencer)}
                                            title="Assign to Campaign"
                                        >
                                            🎯 Assign to Campaign
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Assignment Modal */}
            {showAssignModal && selectedInfluencer && (
                <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>🎯 Assign to Campaign</h2>
                            <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
                        </div>

                        <div className="modal-body">
                            <p className="modal-subtitle">
                                Select a campaign to assign <strong>{selectedInfluencer.full_name || selectedInfluencer.specialization || 'this influencer'}</strong>
                            </p>

                            {campaigns.length === 0 ? (
                                <div className="empty-campaigns">
                                    <p>📋 No active campaigns found</p>
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => navigate('/create-campaign')}
                                    >
                                        Create Campaign First
                                    </button>
                                </div>
                            ) : (
                                <div className="campaigns-list">
                                    {campaigns.map((campaign) => (
                                        <div
                                            key={campaign.id}
                                            className="campaign-option"
                                            onClick={() => assignToCampaign(campaign.id)}
                                        >
                                            <div className="campaign-info">
                                                <h4>{campaign.title}</h4>
                                                <p className="campaign-desc">
                                                    {campaign.description?.substring(0, 80)}...
                                                </p>
                                                <div className="campaign-meta">
                                                    <span>💰 Budget: {formatPrice(campaign.budget)}</span>
                                                    <span>📱 {campaign.preferred_platforms}</span>
                                                    <span className="campaign-status">{campaign.status}</span>
                                                </div>
                                            </div>
                                            <button className="btn btn-primary btn-sm">
                                                Select →
                                            </button>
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

export default InfluencerSearch;
