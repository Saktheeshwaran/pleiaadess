import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import './SmartMatch.css';

interface MatchedInfluencer {
    id: number;
    user_id: number;
    match_score: number;
    match_reasons: string[];
    bio: string;
    specialization: string;
    niches: string[];
    city: string;
    state: string;
    instagram_handle: string;
    instagram_followers: number;
    youtube_handle: string;
    youtube_subscribers: number;
    tiktok_handle: string;
    tiktok_followers: number;
    instagram_engagement_rate: number;
    youtube_engagement_rate: number;
    tiktok_engagement_rate: number;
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

interface StrategyResponse {
    objective: string;
    ideal_profile: string;
    platform_strategy: {
        platform: string;
        content_type: string;
        reason: string;
    }[];
    budget_advice: {
        allocation: string;
        tip: string;
    };
    recommended_influencers: {
        id: number;
        match_score: number;
        match_reasons: string[];
    }[];
}

const SmartMatch = () => {
    const { t } = useTranslation();
    const useNavigateCallback = useNavigate();
    const navigate = (path: string | number) => useNavigateCallback(path as any);

    // Wizard State
    const [wizardStep, setWizardStep] = useState(1);
    const [isWizardMode, setIsWizardMode] = useState(true);

    // Form Data
    const [formData, setFormData] = useState({
        budget_range: '',
        business_type: '',
        company_size: '',
        target_platforms: [] as string[],
        influencer_categories: [] as string[],
        brand_name: '',
        product_description: ''
    });

    // Strategy & Results
    const [strategy, setStrategy] = useState<StrategyResponse | null>(null);
    const [results, setResults] = useState<MatchedInfluencer[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [totalAnalyzed, setTotalAnalyzed] = useState(0);

    // Selection state
    const [selectedInfluencers, setSelectedInfluencers] = useState<Set<number>>(new Set());
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

    const handleNext = () => {
        if (wizardStep < 6) setWizardStep(wizardStep + 1);
    };

    const handleBack = () => {
        if (wizardStep > 1) setWizardStep(wizardStep - 1);
    };

    const handleWizardSubmit = async () => {
        setLoading(true);
        setHasSearched(true);
        try {
            // Get Strategy
            const strategyResponse = await api.post('/influencers/ai/strategy', formData);
            setStrategy(strategyResponse.data);

            // Get detailed influencer data for the recommendations
            // We can re-use the recommend endpoint to search using the inferred criteria
            // OR if the strategy response includes full influencer objects, use them.
            // The backend strategy just returns basic info, so let's do a robust search
            // based on the strategy inputs for now, or just trust the backend.

            // Note: The previous backend implemention of strategy returned 'recommended_influencers' with partial data.
            // Let's assume we want to show rich results. 
            // We'll map the strategy recommendations to the 'results' state.
            // Since the strategy endpoint in backend DOES return influencer matches using `get_ai_recommendations`,
            // we should probably enrich that endpoint to return full influencer objects or fetch them here.
            // EXPERIMENTAL: Let's assume we fetch matches based on the strategy outputs.

            // Actually, let's call the regular AI recommend with the strategy parameters
            const recommendResponse = await api.post('/influencers/ai/recommend', {
                industry: formData.influencer_categories[0]?.toLowerCase() || 'general',
                description: formData.product_description,
                budget_range: formData.budget_range,
                platform: formData.target_platforms
            });

            setResults(recommendResponse.data.recommendations || []);
            setTotalAnalyzed(recommendResponse.data.total_analyzed || 0);

        } catch (err) {
            console.error(err);
            toast.error("Failed to generate strategy");
        } finally {
            setLoading(false);
        }
    };

    const toggleSelection = (userId: number) => {
        const newSelection = new Set(selectedInfluencers);
        if (newSelection.has(userId)) {
            newSelection.delete(userId);
        } else {
            newSelection.add(userId);
        }
        setSelectedInfluencers(newSelection);
    };

    const handleProceed = () => {
        if (selectedInfluencers.size === 0) {
            toast.error('Please select at least one influencer');
            return;
        }
        const selectedIds = Array.from(selectedInfluencers);
        localStorage.setItem('selectedInfluencers', JSON.stringify(selectedIds));
        navigate('/create-campaign');
    };

    // --- Helpers ---
    const formatNumber = (num: number) => {
        if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
        if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
        return num.toString();
    };

    const formatPrice = (price: number) => {
        if (!price) return 'Contact for pricing';
        return `₹${price.toLocaleString('en-IN')}`;
    };

    const getMatchScoreColor = (score: number) => {
        if (score >= 80) return 'excellent';
        if (score >= 60) return 'good';
        if (score >= 40) return 'fair';
        return 'low';
    };

    // --- Render Wizard Steps ---
    const renderWizard = () => {
        switch (wizardStep) {
            case 1: // Budget
                return (
                    <div className="wizard-step fade-in">
                        <h3>💰 What's your approximate budget?</h3>
                        <div className="options-list">
                            {['Under $1,000', '$1,000 - $5,000', '$5,000 - $10,000', '$10,000 - $25,000', '$50,000+'].map(opt => (
                                <label key={opt} className={`radio-option ${formData.budget_range === opt ? 'selected' : ''}`}>
                                    <input type="radio" name="budget" value={opt} checked={formData.budget_range === opt} onChange={(e) => setFormData({ ...formData, budget_range: e.target.value })} />
                                    {opt}
                                </label>
                            ))}
                        </div>
                    </div>
                );
            case 2: // Business Type
                return (
                    <div className="wizard-step fade-in">
                        <h3>🏢 What type of business are you?</h3>
                        <div className="options-list">
                            {['Agency', 'E-commerce', 'Website/App', 'Local Business', 'Other'].map(opt => (
                                <label key={opt} className={`radio-option ${formData.business_type === opt ? 'selected' : ''}`}>
                                    <input type="radio" name="business" value={opt} checked={formData.business_type === opt} onChange={(e) => setFormData({ ...formData, business_type: e.target.value })} />
                                    {opt}
                                </label>
                            ))}
                        </div>
                    </div>
                );
            case 3: // Company Size
                return (
                    <div className="wizard-step fade-in">
                        <h3>👥 Team Size</h3>
                        <div className="options-list">
                            {['Just me', '2-10', '11-50', '51-500', '500+'].map(opt => (
                                <label key={opt} className={`radio-option ${formData.company_size === opt ? 'selected' : ''}`}>
                                    <input type="radio" name="size" value={opt} checked={formData.company_size === opt} onChange={(e) => setFormData({ ...formData, company_size: e.target.value })} />
                                    {opt}
                                </label>
                            ))}
                        </div>
                    </div>
                );
            case 4: // Platforms
                return (
                    <div className="wizard-step fade-in">
                        <h3>📱 Target Platforms</h3>
                        <div className="options-list">
                            {['Instagram', 'TikTok', 'YouTube', 'UGC', 'Twitter'].map(opt => (
                                <label key={opt} className={`radio-option ${formData.target_platforms.includes(opt) ? 'selected' : ''}`}>
                                    <input type="checkbox" checked={formData.target_platforms.includes(opt)} onChange={(e) => {
                                        const newP = e.target.checked ? [...formData.target_platforms, opt] : formData.target_platforms.filter(p => p !== opt);
                                        setFormData({ ...formData, target_platforms: newP });
                                    }} />
                                    {opt}
                                </label>
                            ))}
                        </div>
                    </div>
                );
            case 5: // Categories
                return (
                    <div className="wizard-step fade-in">
                        <h3>🏷️ Influencer Categories</h3>
                        <div className="options-grid">
                            {['Beauty', 'Fashion', 'Travel', 'Health & Fitness', 'Food', 'Tech', 'Business', 'Lifestyle'].map(opt => (
                                <div key={opt} className={`grid-option ${formData.influencer_categories.includes(opt) ? 'selected' : ''}`} onClick={() => {
                                    const newC = formData.influencer_categories.includes(opt) ? formData.influencer_categories.filter(c => c !== opt) : [...formData.influencer_categories, opt];
                                    setFormData({ ...formData, influencer_categories: newC });
                                }}>
                                    {opt}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 6: // Brand Details
                return (
                    <div className="wizard-step fade-in">
                        <h3>📝 Brand Details</h3>
                        <div className="form-group">
                            <label>Product Description & Goals</label>
                            <textarea className="form-textarea" rows={4} value={formData.product_description} onChange={(e) => setFormData({ ...formData, product_description: e.target.value })} placeholder="Describe what you want to achieve..." />
                        </div>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <div className="smart-match-container">
            <div className="smart-match-header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => navigate('/')}>
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                        <span className="gradient-text" style={{ fontWeight: '700', fontSize: '1.25rem' }}>Pleiadess</span>
                    </div>
                    <button className="btn-back" onClick={() => navigate(-1)}>← Back</button>
                </div>
                <h1>🤖 <span className="gradient-text">Smart Match</span></h1>
                <p className="subtitle">Campaign Strategy & Influencer Discovery</p>
            </div>

            {/* Content Area */}
            {!hasSearched ? (
                <div className="smart-form-card wizard-mode">
                    {renderWizard()}

                    <div className="wizard-footer">
                        {wizardStep > 1 && <button className="btn-text" onClick={handleBack}>Back</button>}
                        <div style={{ flexGrow: 1 }}></div>
                        {wizardStep < 6 ? (
                            <button className="btn-black" onClick={handleNext}>Continue</button>
                        ) : (
                            <button className="btn-black" onClick={handleWizardSubmit}>✨ Generate Strategy</button>
                        )}
                    </div>

                    <div className="progress-bar-container">
                        <div className="progress-fill" style={{ width: `${(wizardStep / 6) * 100}%` }}></div>
                    </div>
                </div>
            ) : (
                /* RESULTS VIEW */
                <div className="results-section fade-in">
                    {/* Strategy Dashboard */}
                    {strategy && (
                        <div className="strategy-dashboard">
                            <div className="strategy-card objective-card">
                                <h3>🎯 Objective</h3>
                                <p>{strategy.objective}</p>
                            </div>
                            <div className="strategy-grid-top">
                                <div className="strategy-card">
                                    <h3>👤 Ideal Profile</h3>
                                    <p>{strategy.ideal_profile}</p>
                                </div>
                                <div className="strategy-card">
                                    <h3>💰 Budget Advice</h3>
                                    <p><strong>{strategy.budget_advice.allocation}</strong></p>
                                    <p className="tip">{strategy.budget_advice.tip}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Regular Results List */}
                    <div className="results-header">
                        <h2>Running Smart Match... Found {results.length} Influencers</h2>
                        <div className="view-toggle">
                            <button className={`toggle-btn ${viewMode === 'grid' ? 'active' : ''}`} onClick={() => setViewMode('grid')}>⊞ Grid</button>
                            <button className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`} onClick={() => setViewMode('list')}>☰ List</button>
                        </div>
                    </div>

                    {loading ? (
                        <div className="loading-state">
                            <div className="spinner large"></div>
                            <p>Analyzing strategy matches...</p>
                        </div>
                    ) : (
                        <div className={viewMode === 'grid' ? "results-grid" : "results-list"}>
                            {results.map((influencer, index) => (
                                viewMode === 'grid' ? (
                                    <div key={influencer.id} className={`result-card ${selectedInfluencers.has(influencer.user_id) ? 'selected' : ''}`} onClick={() => toggleSelection(influencer.user_id)}>
                                        <div className="rank-badge">#{index + 1}</div>
                                        <div className="selection-check">{selectedInfluencers.has(influencer.user_id) ? '✓' : ''}</div>
                                        <div className={`match-score ${getMatchScoreColor(influencer.match_score)}`}>{Math.round(influencer.match_score)}% Match</div>
                                        <div className="influencer-main">
                                            <div className="influencer-details">
                                                <h4>{influencer.specialization || 'Creator'} {influencer.has_verification_badge && '✓'}</h4>
                                                <span className="location">📍 {influencer.city}</span>
                                            </div>
                                        </div>
                                        <div className="social-stats">
                                            {influencer.instagram_followers > 0 && <span>📸 {formatNumber(influencer.instagram_followers)}</span>}
                                        </div>
                                    </div>
                                ) : (
                                    /* List Row Simple */
                                    <div key={influencer.id} className={`list-row ${selectedInfluencers.has(influencer.user_id) ? 'selected' : ''}`} onClick={() => toggleSelection(influencer.user_id)}>
                                        <span>#{index + 1}</span>
                                        <span>{influencer.specialization}</span>
                                        <span>{Math.round(influencer.match_score)}% Match</span>
                                        <span>{formatNumber(influencer.instagram_followers)} Followers</span>
                                    </div>
                                )
                            ))}
                            {results.length === 0 && <p className="no-res">No matches found for this strategy.</p>}
                        </div>
                    )}

                    {selectedInfluencers.size > 0 && (
                        <div className="sticky-action-bar">
                            <button className="btn-success" onClick={handleProceed}>Proceed with {selectedInfluencers.size} Selected</button>
                        </div>
                    )}

                    <button className="btn-text" onClick={() => setHasSearched(false)}>← Start Over</button>
                </div>
            )}
        </div>
    );
};

export default SmartMatch;
