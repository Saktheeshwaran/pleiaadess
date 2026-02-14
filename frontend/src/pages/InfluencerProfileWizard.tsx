import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import FileUpload from '../components/FileUpload';
import './InfluencerProfileWizard.css';

// Step types
interface BasicInfo {
    bio: string;
    specialization: string;
    location: string;
    niches: string[];
    portfolio_url: string;
}

interface SocialInfo {
    instagram_handle: string;
    instagram_followers: number;
    youtube_handle: string;
    youtube_subscribers: number;
    tiktok_handle: string;
    tiktok_followers: number;
}

interface PricingInfo {
    price_per_post_instagram: number;
    price_per_video_youtube: number;
    price_per_video_tiktok: number;
}

const CATEGORIES = [
    'Fashion & Beauty',
    'Tech & Gaming',
    'Food & Cooking',
    'Fitness & Health',
    'Travel & Adventure',
    'Lifestyle',
    'Education',
    'Entertainment',
    'Business & Finance',
    'Art & Photography',
    'Music',
    'Parenting',
    'Sports',
    'Other'
];

const NICHES = [
    'Fashion', 'Beauty', 'Skincare', 'Makeup', 'Tech', 'Gaming', 'Food',
    'Cooking', 'Fitness', 'Health', 'Wellness', 'Travel', 'Adventure',
    'Lifestyle', 'Education', 'Entertainment', 'Comedy', 'Finance',
    'Art', 'Photography', 'Music', 'Dance', 'Parenting', 'Sports', 'DIY'
];

const STEPS = ['Details', 'Social Media', 'Images', 'Pricing', 'Review'];

const InfluencerProfileWizard = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState(0);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [fetchingSocial, setFetchingSocial] = useState<string | null>(null);

    // Form data - matching backend model
    const [basicInfo, setBasicInfo] = useState<BasicInfo>({
        bio: '',
        specialization: '',
        location: '',
        niches: [],
        portfolio_url: ''
    });

    const [socialInfo, setSocialInfo] = useState<SocialInfo>({
        instagram_handle: '',
        instagram_followers: 0,
        youtube_handle: '',
        youtube_subscribers: 0,
        tiktok_handle: '',
        tiktok_followers: 0
    });

    const [fetchedProfiles, setFetchedProfiles] = useState<Record<string, any>>({
        instagram: null,
        youtube: null,
        tiktok: null
    });

    const [pricing, setPricing] = useState<PricingInfo>({
        price_per_post_instagram: 1000,
        price_per_video_youtube: 5000,
        price_per_video_tiktok: 2000
    });

    const [profileImage, setProfileImage] = useState<File | null>(null);
    const [profileImagePreview, setProfileImagePreview] = useState<string>('');

    // Location Search State
    const [locationSuggestions, setLocationSuggestions] = useState<any[]>([]);
    const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
    const isSelectingLocation = useRef(false);

    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (basicInfo.location.length >= 3 && !isSelectingLocation.current) {
                try {
                    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(basicInfo.location)}&limit=10&addressdetails=1`);
                    const data = await response.json();

                    // Filter for main cities/towns only
                    const filtered = data.filter((item: any) => {
                        const type = item.type || item.addresstype;
                        return ['city', 'town', 'village', 'administrative'].includes(type) &&
                            (item.address.city || item.address.town || item.address.village);
                    }).map((item: any) => {
                        // Format cleaner name: City, State, Country
                        const city = item.address.city || item.address.town || item.address.village || item.name;
                        const state = item.address.state;
                        const country = item.address.country;
                        const parts = [city, state, country].filter(Boolean);
                        // Remove duplicates and join
                        return {
                            ...item,
                            display_name: [...new Set(parts)].join(', ')
                        };
                    });

                    // Remove duplicates by display_name
                    const unique = filtered.filter((item: any, index: number, self: any[]) =>
                        index === self.findIndex((t: any) => t.display_name === item.display_name)
                    );

                    setLocationSuggestions(unique.slice(0, 5));
                    setShowLocationSuggestions(true);
                } catch (error) {
                    console.error('Error fetching locations:', error);
                }
            } else {
                setShowLocationSuggestions(false);
            }
            // Reset selection flag after effect runs
            if (isSelectingLocation.current) {
                isSelectingLocation.current = false;
            }
        }, 500);

        return () => clearTimeout(delayDebounceFn);
    }, [basicInfo.location]);

    const handleLocationSelect = (display_name: string) => {
        isSelectingLocation.current = true;
        setBasicInfo({ ...basicInfo, location: display_name });
        setShowLocationSuggestions(false);
    };

    // Check auth on mount
    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            navigate('/login');
            return;
        }
        loadExistingProfile();
    }, [navigate]);

    const loadExistingProfile = async () => {
        try {
            setLoading(true);
            const response = await api.get('/influencers/profile/me');
            if (response) {
                // Pre-fill form with existing data
                setBasicInfo({
                    bio: response.bio || '',
                    specialization: response.specialization || '',
                    location: response.location || '',
                    niches: response.niches || [],
                    portfolio_url: response.portfolio_url || ''
                });
                setSocialInfo({
                    instagram_handle: response.instagram_handle || '',
                    instagram_followers: response.instagram_followers || 0,
                    youtube_handle: response.youtube_handle || '',
                    youtube_subscribers: response.youtube_subscribers || 0,
                    tiktok_handle: response.tiktok_handle || '',
                    tiktok_followers: response.tiktok_followers || 0
                });
                setPricing({
                    price_per_post_instagram: response.price_per_post_instagram || 1000,
                    price_per_video_youtube: response.price_per_video_youtube || 5000,
                    price_per_video_tiktok: response.price_per_video_tiktok || 2000
                });
            }
        } catch (error) {
            // No existing profile - that's fine
            console.log('No existing profile found');
        } finally {
            setLoading(false);
        }
    };

    // Extract handle from social media URL
    const extractHandleFromUrl = (url: string, platform: 'instagram' | 'youtube' | 'tiktok'): string => {
        try {
            const cleanUrl = url.trim();

            if (platform === 'instagram') {
                // Instagram patterns: instagram.com/username, @username
                const match = cleanUrl.match(/(?:instagram\.com\/|@)([^/?#]+)/i);
                return match ? match[1].replace('@', '') : cleanUrl.replace('@', '');
            } else if (platform === 'youtube') {
                // YouTube patterns: youtube.com/@username, youtube.com/channel/xxx, youtube.com/c/xxx
                const handleMatch = cleanUrl.match(/youtube\.com\/@([^/?#]+)/i);
                if (handleMatch) return handleMatch[1];

                const channelMatch = cleanUrl.match(/youtube\.com\/(?:c|channel)\/([^/?#]+)/i);
                if (channelMatch) return channelMatch[1];

                return cleanUrl.replace('@', '');
            } else if (platform === 'tiktok') {
                // TikTok patterns: tiktok.com/@username, @username
                const match = cleanUrl.match(/(?:tiktok\.com\/|)@?([^/?#]+)/i);
                return match ? match[1].replace('@', '') : cleanUrl.replace('@', '');
            }
            return cleanUrl;
        } catch {
            return url;
        }
    };

    // Fetch profile data from social media URL
    const fetchSocialProfile = async (platform: 'instagram' | 'youtube' | 'tiktok', url: string) => {
        if (!url.trim()) return;
        setFetchingSocial(platform);

        try {
            // Call backend to fetch real data
            const response = await api.post('/social/fetch-profile', { url, platform });

            if (response && response.success) {
                const username = response.username?.replace(/^@/, '') || '';
                const { followers, display_name } = response;

                if (platform === 'instagram') {
                    setSocialInfo(prev => ({
                        ...prev,
                        instagram_handle: username,
                        instagram_followers: followers || prev.instagram_followers
                    }));
                    setFetchedProfiles(prev => ({ ...prev, instagram: response }));
                    toast.success(`Instagram data fetched for @${username}`);
                } else if (platform === 'youtube') {
                    setSocialInfo(prev => ({
                        ...prev,
                        youtube_handle: username,
                        youtube_subscribers: followers || prev.youtube_subscribers
                    }));
                    setFetchedProfiles(prev => ({ ...prev, youtube: response }));
                    if (response.success) {
                        toast.success(`YouTube data fetched for ${display_name || username}`);
                    } else {
                        toast.error(response.error || 'Could not fetch live stats, handle extracted only');
                    }
                } else if (platform === 'tiktok') {
                    setSocialInfo(prev => ({
                        ...prev,
                        tiktok_handle: username,
                        tiktok_followers: followers || prev.tiktok_followers
                    }));
                    setFetchedProfiles(prev => ({ ...prev, tiktok: response }));
                    toast.success(`TikTok data fetched for @${username}`);
                }
            } else {
                // Fallback to extraction if fetch fails
                const handle = extractHandleFromUrl(url, platform);
                toast.error(response?.error || 'Could not fetch live stats, handle extracted only');

                if (platform === 'instagram') setSocialInfo(prev => ({ ...prev, instagram_handle: handle }));
                else if (platform === 'youtube') setSocialInfo(prev => ({ ...prev, youtube_handle: handle }));
                else if (platform === 'tiktok') setSocialInfo(prev => ({ ...prev, tiktok_handle: handle }));
            }
        } catch (error) {
            console.error('Fetch social error:', error);
            const handle = extractHandleFromUrl(url, platform);
            toast.error('Connection error, handle extracted only');

            if (platform === 'instagram') setSocialInfo(prev => ({ ...prev, instagram_handle: handle }));
            else if (platform === 'youtube') setSocialInfo(prev => ({ ...prev, youtube_handle: handle }));
            else if (platform === 'tiktok') setSocialInfo(prev => ({ ...prev, tiktok_handle: handle }));
        } finally {
            setFetchingSocial(null);
        }
    };

    // Render a small preview card for the social profile
    const renderSocialPreview = (platform: 'instagram' | 'youtube' | 'tiktok') => {
        const profile = fetchedProfiles[platform];
        if (!profile || !profile.success) return null;

        const isYoutube = platform === 'youtube';
        const color = isYoutube ? '#FF0000' : '#E1306C'; // Simplified for preview

        return (
            <div style={{
                marginTop: '1rem',
                padding: '1rem',
                borderRadius: '8px',
                background: 'rgba(0,0,0,0.03)',
                border: `1px solid rgba(0,0,0,0.1)`,
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
            }}>
                {profile.profile_image && (
                    <img
                        src={profile.profile_image}
                        alt={profile.username}
                        style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                )}
                <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
                        {profile.display_name || profile.username}
                        {profile.is_verified && <span style={{ color: '#1DA1F2', marginLeft: '4px' }}>✓</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>
                        {profile.followers?.toLocaleString() || 0} {isYoutube ? 'Subscribers' : 'Followers'}
                    </div>
                </div>
                <div style={{ fontSize: '1.2rem' }}>
                    {isYoutube ? '🎬' : '📸'}
                </div>
            </div>
        );
    };

    const handleNext = () => {
        if (validateCurrentStep()) {
            setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
            window.scrollTo(0, 0);
        }
    };

    const handleBack = () => {
        setCurrentStep(prev => Math.max(prev - 1, 0));
        window.scrollTo(0, 0);
    };

    const validateCurrentStep = (): boolean => {
        switch (currentStep) {
            case 0: // Details
                if (!basicInfo.bio.trim() || basicInfo.bio.length < 20) {
                    toast.error('Please write a bio (at least 20 characters)');
                    return false;
                }
                if (!basicInfo.specialization) {
                    toast.error('Please select a category');
                    return false;
                }
                return true;
            case 1: // Social Media
                const hasSocial = socialInfo.instagram_handle || socialInfo.youtube_handle || socialInfo.tiktok_handle;
                if (!hasSocial) {
                    toast.error('Please add at least one social media account');
                    return false;
                }
                return true;
            case 2: // Images
                // Optional, but could enforce profile photo here if needed
                return true;
            case 3: // Pricing
                return true;
            default:
                return true;
        }
    };

    const toggleNiche = (niche: string) => {
        if (basicInfo.niches.includes(niche)) {
            setBasicInfo({
                ...basicInfo,
                niches: basicInfo.niches.filter(n => n !== niche)
            });
        } else if (basicInfo.niches.length < 5) {
            setBasicInfo({
                ...basicInfo,
                niches: [...basicInfo.niches, niche]
            });
        } else {
            toast.error('Maximum 5 niches allowed');
        }
    };

    const handleProfileImageUpload = (files: File[]) => {
        if (files.length > 0) {
            setProfileImage(files[0]);
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfileImagePreview(reader.result as string);
            };
            reader.readAsDataURL(files[0]);
        }
    };

    const handleSubmit = async () => {
        try {
            setSubmitting(true);

            // Prepare the profile data matching backend model
            const profileData = {
                bio: basicInfo.bio,
                specialization: basicInfo.specialization,
                niches: basicInfo.niches,
                portfolio_url: basicInfo.portfolio_url,
                instagram_handle: socialInfo.instagram_handle,
                instagram_followers: socialInfo.instagram_followers,
                youtube_handle: socialInfo.youtube_handle,
                youtube_subscribers: socialInfo.youtube_subscribers,
                tiktok_handle: socialInfo.tiktok_handle,
                tiktok_followers: socialInfo.tiktok_followers,
                price_per_post_instagram: pricing.price_per_post_instagram,
                price_per_video_youtube: pricing.price_per_video_youtube,
                price_per_video_tiktok: pricing.price_per_video_tiktok
            };

            // Create or update profile
            await api.post('/influencers/profile', profileData);

            // Link social accounts to their dedicated table for metrics tracking
            const platforms = [
                { key: 'instagram', handle: socialInfo.instagram_handle, platform: 'instagram' },
                { key: 'youtube', handle: socialInfo.youtube_handle, platform: 'youtube' },
                { key: 'tiktok', handle: socialInfo.tiktok_handle, platform: 'tiktok' }
            ];

            for (const p of platforms) {
                if (p.handle) {
                    try {
                        const fetched = fetchedProfiles[p.key];
                        await api.post('/kyc/social-accounts', {
                            platform: p.platform,
                            handle: p.handle.replace(/^@/, ''),
                            profile_url: fetched?.profile_url || undefined,
                            followers: fetched?.followers || (p.key === 'youtube' ? socialInfo.youtube_subscribers : (p.key === 'instagram' ? socialInfo.instagram_followers : socialInfo.tiktok_followers)),
                            engagement_rate: fetched?.engagement_rate || 0
                        });
                    } catch (err: any) {
                        // If already linked, skip or log (backend returns 400 if already exists)
                        console.log(`Note: ${p.platform} might already be linked or error:`, err.response?.data?.detail);
                    }
                }
            }

            toast.success('Profile and social accounts saved successfully! 🎉');

            // Redirect to dashboard after 2 seconds
            setTimeout(() => {
                navigate('/dashboard');
            }, 2000);

        } catch (error: any) {
            console.error('Profile creation error:', error);
            const errorMessage = error.response?.data?.detail || 'Failed to create profile. Please try again.';
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="wizard-container">
                <div className="wizard-loading">
                    <div className="spinner"></div>
                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="wizard-container">
            {/* Progress Header */}
            <div className="wizard-header">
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
                <h1>✨ Create Your Influencer Profile</h1>
                <p className="wizard-subtitle">
                    Complete your profile to start receiving collaboration requests
                </p>
            </div>

            {/* Step Progress */}
            <div className="wizard-progress">
                {STEPS.map((step, index) => (
                    <div
                        key={step}
                        className={`progress-step ${index === currentStep ? 'active' : ''} ${index < currentStep ? 'completed' : ''}`}
                    >
                        <div className="step-number">
                            {index < currentStep ? '✓' : index + 1}
                        </div>
                        <span className="step-label">{step}</span>
                    </div>
                ))}
            </div>

            {/* Step Content */}
            <div className="wizard-content">
                {/* Step 1: Details */}
                {currentStep === 0 && (
                    <div className="step-content animate-fade-in">
                        <h2>📝 Details</h2>
                        <p className="step-description">Tell brands about yourself</p>

                        <div className="form-group" style={{ position: 'relative' }}>
                            <label className="form-label">Location *</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="City - Enter first 3 letters..."
                                value={basicInfo.location}
                                onChange={(e) => setBasicInfo({ ...basicInfo, location: e.target.value })}
                                onFocus={() => {
                                    if (basicInfo.location.length >= 3 && locationSuggestions.length > 0) {
                                        setShowLocationSuggestions(true);
                                    }
                                }}
                                onBlur={() => {
                                    // Delay hiding to allow click event to register
                                    setTimeout(() => setShowLocationSuggestions(false), 200);
                                }}
                            />
                            {showLocationSuggestions && locationSuggestions.length > 0 && (
                                <ul className="location-suggestions">
                                    {locationSuggestions.map((place, index) => (
                                        <li
                                            key={index}
                                            onMouseDown={() => handleLocationSelect(place.display_name)}
                                        >
                                            <span className="location-name">{place.display_name.split(',')[0]}</span>
                                            <span className="location-details">
                                                {place.display_name.split(',').slice(1).join(',')}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div className="form-group">
                            <label className="form-label">Bio/Description *</label>
                            <textarea
                                className="form-textarea"
                                placeholder="What do you sell? What is your mission? Be specific..."
                                rows={4}
                                value={basicInfo.bio}
                                onChange={(e) => setBasicInfo({ ...basicInfo, bio: e.target.value })}
                            />
                            <span className="char-count">{basicInfo.bio.length}/500</span>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Main Category *</label>
                            <select
                                className="form-select"
                                value={basicInfo.specialization}
                                onChange={(e) => setBasicInfo({ ...basicInfo, specialization: e.target.value })}
                            >
                                <option value="">Select your main niche</option>
                                {CATEGORIES.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Content Niches (Select up to 5)</label>
                            <div className="niche-chips">
                                {NICHES.map(niche => (
                                    <button
                                        key={niche}
                                        type="button"
                                        className={`niche-chip ${basicInfo.niches.includes(niche) ? 'selected' : ''}`}
                                        onClick={() => toggleNiche(niche)}
                                    >
                                        {niche}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 2: Social Media */}
                {currentStep === 1 && (
                    <div className="step-content animate-fade-in">
                        <h2>📱 Social Media Accounts</h2>
                        <p className="step-description">Paste your profile URL or enter your handle - we'll extract the details!</p>

                        <div className="social-form-grid">
                            {/* Instagram */}
                            <div className="social-input-group instagram">
                                <div className="social-icon">📸</div>
                                <div className="social-input-wrapper">
                                    <label>Instagram</label>
                                    <div className="social-input-row">
                                        <input
                                            type="text"
                                            placeholder="Paste URL or @username"
                                            value={socialInfo.instagram_handle}
                                            onChange={(e) => setSocialInfo({ ...socialInfo, instagram_handle: e.target.value })}
                                            onBlur={(e) => {
                                                if (e.target.value) fetchSocialProfile('instagram', e.target.value);
                                            }}
                                        />
                                        <button
                                            className="btn-icon"
                                            onClick={() => fetchSocialProfile('instagram', socialInfo.instagram_handle)}
                                            title="Refresh Data"
                                        >
                                            🔄
                                        </button>
                                        {fetchingSocial === 'instagram' && <div className="mini-spinner"></div>}
                                    </div>
                                    <div className="follower-input">
                                        <label>Followers</label>
                                        <input
                                            type="text"
                                            placeholder="Auto-fetched"
                                            readOnly
                                            value={socialInfo.instagram_followers?.toLocaleString() || ''}
                                            className="form-input readonly-input"
                                        />
                                    </div>
                                </div>
                                {renderSocialPreview('instagram')}
                            </div>

                            {/* YouTube */}
                            <div className="social-input-group youtube">
                                <div className="social-icon">🎬</div>
                                <div className="social-input-wrapper">
                                    <label>YouTube</label>
                                    <div className="social-input-row">
                                        <input
                                            type="text"
                                            placeholder="Paste URL or @channel"
                                            value={socialInfo.youtube_handle}
                                            onChange={(e) => setSocialInfo({ ...socialInfo, youtube_handle: e.target.value })}
                                            onBlur={(e) => {
                                                if (e.target.value) fetchSocialProfile('youtube', e.target.value);
                                            }}
                                        />
                                        <button
                                            className="btn-icon"
                                            onClick={() => fetchSocialProfile('youtube', socialInfo.youtube_handle)}
                                            title="Refresh Data"
                                        >
                                            🔄
                                        </button>
                                        {fetchingSocial === 'youtube' && <div className="mini-spinner"></div>}
                                    </div>
                                    <div className="follower-input">
                                        <label>Subscribers</label>
                                        <input
                                            type="text"
                                            placeholder="Auto-fetched"
                                            readOnly
                                            value={socialInfo.youtube_subscribers?.toLocaleString() || ''}
                                            className="form-input readonly-input"
                                        />
                                    </div>
                                </div>
                                {renderSocialPreview('youtube')}
                            </div>

                            {/* TikTok */}
                            <div className="social-input-group tiktok">
                                <div className="social-icon">🎵</div>
                                <div className="social-input-wrapper">
                                    <label>TikTok</label>
                                    <div className="social-input-row">
                                        <input
                                            type="text"
                                            placeholder="Paste URL or @username"
                                            value={socialInfo.tiktok_handle}
                                            onChange={(e) => setSocialInfo({ ...socialInfo, tiktok_handle: e.target.value })}
                                            onBlur={(e) => {
                                                if (e.target.value) fetchSocialProfile('tiktok', e.target.value);
                                            }}
                                        />
                                        <button
                                            className="btn-icon"
                                            onClick={() => fetchSocialProfile('tiktok', socialInfo.tiktok_handle)}
                                            title="Refresh Data"
                                        >
                                            🔄
                                        </button>
                                        {fetchingSocial === 'tiktok' && <div className="mini-spinner"></div>}
                                    </div>
                                    <div className="follower-input">
                                        <label>Followers</label>
                                        <input
                                            type="text"
                                            placeholder="Auto-fetched"
                                            readOnly
                                            value={socialInfo.tiktok_followers?.toLocaleString() || ''}
                                            className="form-input readonly-input"
                                        />
                                    </div>
                                </div>
                                {renderSocialPreview('tiktok')}
                            </div>
                        </div>

                        <div className="social-hint">
                            <span className="hint-icon">💡</span>
                            <p>
                                <strong>Pro tip:</strong> Paste your full profile URL (e.g., https://instagram.com/yourusername)
                                and we'll automatically extract your handle. Enter follower counts manually for accuracy.
                            </p>
                        </div>
                    </div>
                )}

                {/* Step 3: Images (Moved from Basic Info) */}
                {currentStep === 2 && (
                    <div className="step-content animate-fade-in">
                        <h2>🖼️ Profile Images</h2>
                        <p className="step-description">Add your best photos to stand out</p>

                        <div className="form-section">

                            <div className="profile-image-section">
                                <h3 className="profile-name-header">Profile Photo</h3>
                                <div className="profile-upload-container">
                                    {profileImagePreview && (
                                        <div className="current-image-preview">
                                            <img src={profileImagePreview} alt="Profile" />
                                            <button
                                                className="btn-remove-image"
                                                onClick={() => {
                                                    setProfileImage(null);
                                                    setProfileImagePreview('');
                                                }}
                                                title="Remove photo"
                                            >
                                                🗑️
                                            </button>
                                        </div>
                                    )}

                                    <div className="upload-area-wrapper">
                                        <h4 className="upload-label">Upload new photo</h4>
                                        <div className="upload-box">
                                            <FileUpload
                                                onFileSelect={(file) => {
                                                    setProfileImage(file);
                                                    const reader = new FileReader();
                                                    reader.onloadend = () => {
                                                        setProfileImagePreview(reader.result as string);
                                                    };
                                                    reader.readAsDataURL(file);
                                                }}
                                                acceptedTypes={['image/jpeg', 'image/png', 'image/webp', 'image/gif']}
                                                maxSizeMB={5}
                                                label="Upload or drop your file here"
                                                icon="🖼️"
                                            />
                                        </div>
                                        <div className="upload-helper-text">
                                            <p>Accepted file types: .jpg, .jpeg, .png, .gif, .heic, .heif</p>
                                            <p>Note: burst and live images will be converted to a still image.</p>
                                            <p>For best results, upload a square image at least 200 px by 200 px.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Portfolio URL (Optional)</label>
                            <input
                                type="url"
                                className="form-input"
                                placeholder="https://yourportfolio.com"
                                value={basicInfo.portfolio_url}
                                onChange={(e) => setBasicInfo({ ...basicInfo, portfolio_url: e.target.value })}
                            />
                        </div>
                    </div>
                )}

                {/* Step 4: Pricing */}
                {currentStep === 3 && (
                    <div className="step-content animate-fade-in">
                        <h2>💰 Set Your Rates</h2>
                        <p className="step-description">Set your pricing for brand collaborations (in INR)</p>

                        <div className="pricing-form">
                            <div className="rate-cards">
                                <div className="rate-card">
                                    <div className="rate-icon">📸</div>
                                    <div className="rate-info">
                                        <label>Instagram Post</label>
                                        <div className="price-input">
                                            <span className="currency">₹</span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={pricing.price_per_post_instagram}
                                                onChange={(e) => setPricing({ ...pricing, price_per_post_instagram: parseInt(e.target.value) || 0 })}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="rate-card">
                                    <div className="rate-icon">🎬</div>
                                    <div className="rate-info">
                                        <label>YouTube Video</label>
                                        <div className="price-input">
                                            <span className="currency">₹</span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={pricing.price_per_video_youtube}
                                                onChange={(e) => setPricing({ ...pricing, price_per_video_youtube: parseInt(e.target.value) || 0 })}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="rate-card">
                                    <div className="rate-icon">🎵</div>
                                    <div className="rate-info">
                                        <label>TikTok Video</label>
                                        <div className="price-input">
                                            <span className="currency">₹</span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={pricing.price_per_video_tiktok}
                                                onChange={(e) => setPricing({ ...pricing, price_per_video_tiktok: parseInt(e.target.value) || 0 })}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="pricing-tip">
                                <span>💡</span>
                                <p>Set competitive rates based on your follower count and engagement. You can always negotiate with brands!</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 5: Review */}
                {currentStep === 4 && (
                    <div className="step-content animate-fade-in">
                        <h2>✅ Review Your Profile</h2>
                        <p className="step-description">Make sure everything looks good before submitting</p>

                        <div className="review-sections">
                            <div className="review-section">
                                <h3>📝 Details</h3>
                                <div className="review-details">
                                    <p><strong>Category:</strong> {basicInfo.specialization || 'Not specified'}</p>
                                    <p><strong>Niches:</strong> {basicInfo.niches.length > 0 ? basicInfo.niches.join(', ') : 'None selected'}</p>
                                    <p><strong>Location:</strong> {basicInfo.location || 'Not specified'}</p>
                                    {basicInfo.portfolio_url && (
                                        <p><strong>Portfolio:</strong> <a href={basicInfo.portfolio_url} target="_blank" rel="noopener noreferrer">{basicInfo.portfolio_url}</a></p>
                                    )}
                                </div>
                                <p className="review-bio">{basicInfo.bio}</p>
                            </div>

                            <div className="review-section">
                                <h3>📱 Social Media</h3>
                                <div className="review-social">
                                    {socialInfo.instagram_handle && (
                                        <span>📸 @{socialInfo.instagram_handle} ({socialInfo.instagram_followers.toLocaleString()} followers)</span>
                                    )}
                                    {socialInfo.youtube_handle && (
                                        <span>🎬 @{socialInfo.youtube_handle} ({socialInfo.youtube_subscribers.toLocaleString()} subs)</span>
                                    )}
                                    {socialInfo.tiktok_handle && (
                                        <span>🎵 @{socialInfo.tiktok_handle} ({socialInfo.tiktok_followers.toLocaleString()} followers)</span>
                                    )}
                                </div>
                            </div>

                            <div className="review-section">
                                <h3>💰 Pricing</h3>
                                <div className="review-pricing">
                                    <span>📸 Instagram: ₹{pricing.price_per_post_instagram.toLocaleString()}/post</span>
                                    <span>🎬 YouTube: ₹{pricing.price_per_video_youtube.toLocaleString()}/video</span>
                                    <span>🎵 TikTok: ₹{pricing.price_per_video_tiktok.toLocaleString()}/video</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <div className="wizard-navigation">
                {currentStep > 0 && (
                    <button
                        className="btn btn-secondary"
                        onClick={handleBack}
                        disabled={submitting}
                    >
                        ← Back
                    </button>
                )}

                <div className="nav-spacer"></div>

                {currentStep < STEPS.length - 1 ? (
                    <button
                        className="btn btn-primary"
                        onClick={handleNext}
                    >
                        Next →
                    </button>
                ) : (
                    <button
                        className="btn btn-primary btn-submit"
                        onClick={handleSubmit}
                        disabled={submitting}
                    >
                        {submitting ? (
                            <>
                                <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                                Creating Profile...
                            </>
                        ) : (
                            '🚀 Create Profile'
                        )}
                    </button>
                )}
            </div>
        </div>
    );
};

export default InfluencerProfileWizard;
