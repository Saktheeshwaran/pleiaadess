import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import './Explore.css';

interface Platform {
    name: string;
    handle: string;
    followers: number;
    engagement_rate: number;
    verified: boolean;
}

interface Influencer {
    id: number;
    user_id: number;
    full_name: string;
    profile_image: string | null;
    bio: string;
    specialization: string;
    niches: string[];
    location: string;
    total_followers: number;
    best_engagement_rate: number;
    platforms: Platform[];
    price_range: {
        min: number;
        instagram: number;
        youtube: number;
        tiktok: number;
    };
    average_rating: number;
    total_campaigns_completed: number;
    has_verification_badge: boolean;
    member_since: string;
}

interface ExploreResponse {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
    influencers: Influencer[];
}

const Explore = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user } = useAuthStore();

    // State
    const [influencers, setInfluencers] = useState<Influencer[]>([]);
    const [loading, setLoading] = useState(true);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Filters
    const [platform, setPlatform] = useState('all');
    const [niche, setNiche] = useState('');
    const [minFollowers, setMinFollowers] = useState('');
    const [maxFollowers, setMaxFollowers] = useState('');
    const [minEngagement, setMinEngagement] = useState('');
    const [maxEngagement, setMaxEngagement] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [location, setLocation] = useState('');
    const [verifiedOnly, setVerifiedOnly] = useState(false);
    const [sortBy, setSortBy] = useState('followers');

    // Load influencers
    const loadInfluencers = async (page: number = 1) => {
        try {
            setLoading(true);

            // Build query parameters
            const params: any = {
                page,
                limit: 24,
                sort_by: sortBy
            };

            if (platform && platform !== 'all') params.platform = platform;
            if (niche) params.niche = niche;
            if (minFollowers) params.min_followers = parseInt(minFollowers);
            if (maxFollowers) params.max_followers = parseInt(maxFollowers);
            if (minEngagement) params.min_engagement = parseFloat(minEngagement);
            if (maxEngagement) params.max_engagement = parseFloat(maxEngagement);
            if (minPrice) params.min_price = parseInt(minPrice);
            if (maxPrice) params.max_price = parseInt(maxPrice);
            if (location) params.location = location;
            if (verifiedOnly) params.verified_only = true;

            const response: ExploreResponse = await api.get('/influencers/explore', { params });

            setInfluencers(response.influencers);
            setTotalCount(response.total);
            setCurrentPage(response.page);
            setTotalPages(response.total_pages);
        } catch (error: any) {
            console.error('Failed to load influencers:', error);
            toast.error('Failed to load influencers');
        } finally {
            setLoading(false);
        }
    };

    // Load on mount and when filters change
    useEffect(() => {
        loadInfluencers(1);
    }, [platform, niche, minFollowers, maxFollowers, minEngagement, maxEngagement, minPrice, maxPrice, location, verifiedOnly, sortBy]);

    // Format number (e.g., 1000000 -> 1M)
    const formatNumber = (num: number): string => {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    };

    // Format price
    const formatPrice = (price: number): string => {
        return '₹' + price.toLocaleString('en-IN');
    };

    // Get platform icon
    const getPlatformIcon = (platformName: string): string => {
        switch (platformName) {
            case 'instagram': return '📸';
            case 'youtube': return '🎬';
            case 'tiktok': return '🎵';
            default: return '📱';
        }
    };

    // Clear all filters
    const clearFilters = () => {
        setPlatform('all');
        setNiche('');
        setMinFollowers('');
        setMaxFollowers('');
        setMinEngagement('');
        setMaxEngagement('');
        setMinPrice('');
        setMaxPrice('');
        setLocation('');
        setVerifiedOnly(false);
    };

    // View influencer profile
    const viewProfile = (userId: number) => {
        navigate(`/influencer/${userId}`);
    };

    // Assign to campaign
    const assignToCampaign = (influencer: Influencer) => {
        if (!user) {
            toast('Please login to assign influencers', { icon: '🔐' });
            navigate('/login');
            return;
        }
        // Navigate to campaigns page or open modal
        toast.success(`Opening campaigns for ${influencer.full_name}...`);
        // TODO: Implement campaign assignment modal
    };

    return (
        <div className="explore-container">
            {/* Hero Section */}
            <div className="explore-hero">
                <button className="back-button" onClick={() => navigate('/dashboard')}>
                    ← Back to Dashboard
                </button>
                <h1>🔍 <span className="gradient-text">Discover Amazing Influencers</span></h1>
                <p>Find the perfect creators for your brand</p>
            </div>

            <div className="explore-content">
                {/* Filter Sidebar */}
                <aside className="filter-sidebar">
                    <div className="filter-header">
                        <h3>🎯 Filters</h3>
                        <button className="btn-clear-filters" onClick={clearFilters}>
                            Clear All
                        </button>
                    </div>

                    {/* Platform Filter */}
                    <div className="filter-group">
                        <label className="filter-label">Platform</label>
                        <select
                            className="filter-select"
                            value={platform}
                            onChange={(e) => setPlatform(e.target.value)}
                        >
                            <option value="all">All Platforms</option>
                            <option value="instagram">📸 Instagram</option>
                            <option value="youtube">🎬 YouTube</option>
                            <option value="tiktok">🎵 TikTok</option>
                        </select>
                    </div>

                    {/* Niche Filter */}
                    <div className="filter-group">
                        <label className="filter-label">Niche</label>
                        <select
                            className="filter-select"
                            value={niche}
                            onChange={(e) => setNiche(e.target.value)}
                        >
                            <option value="">All Niches</option>
                            <option value="Fashion">👗 Fashion</option>
                            <option value="Tech">💻 Tech</option>
                            <option value="Gaming">🎮 Gaming</option>
                            <option value="Food">🍔 Food</option>
                            <option value="Travel">✈️ Travel</option>
                            <option value="Fitness">💪 Fitness</option>
                            <option value="Beauty">💄 Beauty</option>
                            <option value="Lifestyle">🌟 Lifestyle</option>
                        </select>
                    </div>

                    {/* Followers Range */}
                    <div className="filter-group">
                        <label className="filter-label">Followers</label>
                        <div className="filter-range">
                            <input
                                type="number"
                                className="filter-input"
                                placeholder="Min"
                                value={minFollowers}
                                onChange={(e) => setMinFollowers(e.target.value)}
                            />
                            <span>-</span>
                            <input
                                type="number"
                                className="filter-input"
                                placeholder="Max"
                                value={maxFollowers}
                                onChange={(e) => setMaxFollowers(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Engagement Rate Range */}
                    <div className="filter-group">
                        <label className="filter-label">Engagement Rate (%)</label>
                        <div className="filter-range">
                            <input
                                type="number"
                                className="filter-input"
                                placeholder="Min"
                                value={minEngagement}
                                onChange={(e) => setMinEngagement(e.target.value)}
                                step="0.1"
                            />
                            <span>-</span>
                            <input
                                type="number"
                                className="filter-input"
                                placeholder="Max"
                                value={maxEngagement}
                                onChange={(e) => setMaxEngagement(e.target.value)}
                                step="0.1"
                            />
                        </div>
                    </div>

                    {/* Price Range */}
                    <div className="filter-group">
                        <label className="filter-label">Price Range (₹)</label>
                        <div className="filter-range">
                            <input
                                type="number"
                                className="filter-input"
                                placeholder="Min"
                                value={minPrice}
                                onChange={(e) => setMinPrice(e.target.value)}
                            />
                            <span>-</span>
                            <input
                                type="number"
                                className="filter-input"
                                placeholder="Max"
                                value={maxPrice}
                                onChange={(e) => setMaxPrice(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Location */}
                    <div className="filter-group">
                        <label className="filter-label">Location</label>
                        <input
                            type="text"
                            className="filter-input"
                            placeholder="City or State"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                        />
                    </div>

                    {/* Verified Only */}
                    <div className="filter-group">
                        <label className="filter-checkbox">
                            <input
                                type="checkbox"
                                checked={verifiedOnly}
                                onChange={(e) => setVerifiedOnly(e.target.checked)}
                            />
                            <span>✓ Verified Only</span>
                        </label>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="explore-main">
                    {/* Sort & Results Header */}
                    <div className="explore-header">
                        <div className="results-count">
                            {totalCount} {totalCount === 1 ? 'Influencer' : 'Influencers'} Found
                        </div>
                        <div className="sort-controls">
                            <label>Sort by:</label>
                            <select
                                className="sort-select"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                            >
                                <option value="followers">Most Popular</option>
                                <option value="engagement">Highest Engagement</option>
                                <option value="price">Lowest Price</option>
                                <option value="recent">Recently Joined</option>
                            </select>
                        </div>
                    </div>

                    {/* Loading State */}
                    {loading && (
                        <div className="explore-loading">
                            <div className="spinner"></div>
                            <p>Loading influencers...</p>
                        </div>
                    )}

                    {/* Empty State */}
                    {!loading && influencers.length === 0 && (
                        <div className="explore-empty">
                            <span className="empty-icon">😕</span>
                            <h3>No Influencers Found</h3>
                            <p>Try adjusting your filters to see more results</p>
                            <button className="btn btn-primary" onClick={clearFilters}>
                                Clear Filters
                            </button>
                        </div>
                    )}

                    {/* Influencer Grid */}
                    {!loading && influencers.length > 0 && (
                        <>
                            <div className="influencer-grid">
                                {influencers.map((influencer) => (
                                    <div key={influencer.id} className="influencer-card">
                                        {/* Card Header */}
                                        <div className="card-header">
                                            <div className="card-avatar">
                                                {influencer.profile_image ? (
                                                    <img
                                                        src={`http://localhost:8000${influencer.profile_image}`}
                                                        alt={influencer.full_name}
                                                        className="avatar-image"
                                                        onError={(e) => {
                                                            // Fallback to letter avatar if image fails to load
                                                            e.currentTarget.style.display = 'none';
                                                            const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                                                            if (placeholder) placeholder.style.display = 'flex';
                                                        }}
                                                    />
                                                ) : null}
                                                <span className="avatar-initial" style={{ display: influencer.profile_image ? 'none' : 'flex' }}>
                                                    {influencer.full_name.charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                            {influencer.has_verification_badge && (
                                                <div className="verified-badge" title="Verified">✓</div>
                                            )}
                                        </div>

                                        {/* Card Body */}
                                        <div className="card-body">
                                            <h3 className="card-name">{influencer.full_name}</h3>
                                            {influencer.specialization && (
                                                <p className="card-specialization">{influencer.specialization}</p>
                                            )}

                                            {/* Niches */}
                                            {influencer.niches && influencer.niches.length > 0 && (
                                                <div className="card-niches">
                                                    {influencer.niches.slice(0, 3).map((n, idx) => (
                                                        <span key={idx} className="niche-tag">{n}</span>
                                                    ))}
                                                </div>
                                            )}

                                            {/* Stats */}
                                            <div className="card-stats">
                                                <div className="stat">
                                                    <span className="stat-value">{formatNumber(influencer.total_followers)}</span>
                                                    <span className="stat-label">Followers</span>
                                                </div>
                                                <div className="stat">
                                                    <span className="stat-value">{influencer.best_engagement_rate.toFixed(1)}%</span>
                                                    <span className="stat-label">Engagement</span>
                                                </div>
                                            </div>

                                            {/* Platforms */}
                                            <div className="card-platforms">
                                                {influencer.platforms.map((p, idx) => (
                                                    <div key={idx} className="platform-badge" title={`${p.name}: ${formatNumber(p.followers)}`}>
                                                        <span>{getPlatformIcon(p.name)}</span>
                                                        <span>{formatNumber(p.followers)}</span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Price */}
                                            {influencer.price_range.min > 0 && (
                                                <div className="card-price">
                                                    <span className="price-label">From</span>
                                                    <span className="price-value">{formatPrice(influencer.price_range.min)}</span>
                                                </div>
                                            )}

                                            {/* Location */}
                                            {influencer.location && (
                                                <div className="card-location">
                                                    📍 {influencer.location}
                                                </div>
                                            )}
                                        </div>

                                        {/* Card Actions */}
                                        <div className="card-actions">
                                            <button
                                                className="btn btn-outline btn-sm"
                                                onClick={() => viewProfile(influencer.user_id)}
                                            >
                                                View Profile
                                            </button>
                                            {user?.role === 'advertiser' && (
                                                <button
                                                    className="btn btn-primary btn-sm"
                                                    onClick={() => assignToCampaign(influencer)}
                                                >
                                                    Assign
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="pagination">
                                    <button
                                        className="btn btn-outline"
                                        disabled={currentPage === 1}
                                        onClick={() => loadInfluencers(currentPage - 1)}
                                    >
                                        ← Previous
                                    </button>
                                    <span className="page-info">
                                        Page {currentPage} of {totalPages}
                                    </span>
                                    <button
                                        className="btn btn-outline"
                                        disabled={currentPage === totalPages}
                                        onClick={() => loadInfluencers(currentPage + 1)}
                                    >
                                        Next →
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </main>
            </div>
        </div>
    );
};

export default Explore;
