import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { UserRole } from '../types';
import './CreateCampaign.css';

// Platform options
const PLATFORMS = [
    { id: 'instagram', name: 'Instagram', icon: '📸', color: '#E4405F' },
    { id: 'youtube', name: 'YouTube', icon: '🎬', color: '#FF0000' },
    { id: 'tiktok', name: 'TikTok', icon: '🎵', color: '#000000' },
    { id: 'twitter', name: 'Twitter/X', icon: '🐦', color: '#1DA1F2' },
    { id: 'facebook', name: 'Facebook', icon: '📘', color: '#1877F2' },
    { id: 'linkedin', name: 'LinkedIn', icon: '💼', color: '#0A66C2' },
];

// Categories
const CATEGORIES = [
    { id: 'fashion', name: 'Fashion & Beauty', icon: '👗' },
    { id: 'technology', name: 'Technology', icon: '💻' },
    { id: 'food', name: 'Food & Beverage', icon: '🍔' },
    { id: 'travel', name: 'Travel & Lifestyle', icon: '✈️' },
    { id: 'fitness', name: 'Fitness & Health', icon: '💪' },
    { id: 'gaming', name: 'Gaming', icon: '🎮' },
    { id: 'entertainment', name: 'Entertainment', icon: '🎬' },
    { id: 'education', name: 'Education', icon: '📚' },
    { id: 'finance', name: 'Finance', icon: '💰' },
    { id: 'other', name: 'Other', icon: '📦' },
];

interface UploadedFile {
    file: File;
    preview: string;
    type: 'image' | 'video';
    name: string;
}

const CreateCampaign = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuthStore();
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Access Control: Redirect Influencers
        if (user && user.role === UserRole.INFLUENCER) {
            toast.error('Only brands/advertisers can create campaigns');
            navigate('/dashboard', { replace: true });
        }
    }, [user, navigate]);
    const [currentStep, setCurrentStep] = useState(1);
    const totalSteps = 5;

    // Check if we're in edit mode
    const editState = location.state as { editMode?: boolean; campaignId?: number; campaignData?: any } | null;
    const isEditMode = editState?.editMode || false;
    const editCampaignId = editState?.campaignId;
    const editCampaignData = editState?.campaignData;

    // File refs
    const posterInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);
    const logoInputRef = useRef<HTMLInputElement>(null);

    // Form state
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        budget: '',
        selectedPlatforms: [] as string[],
        category: '',
        requirements: '',
        deliverables: '',
        application_deadline: '',
        max_influencers: '1',
        is_public: true,
        auto_accept: false,
        // Business details
        brandName: '',
        brandWebsite: '',
        brandTagline: '',
        brandColors: '',
        productName: '',
        productDescription: '',
        callToAction: '',
        hashtagsToUse: '',
        mentionsRequired: '',
    });

    // Media uploads
    const [poster, setPoster] = useState<UploadedFile | null>(null);
    const [video, setVideo] = useState<UploadedFile | null>(null);
    const [logo, setLogo] = useState<UploadedFile | null>(null);
    const [additionalAssets, setAdditionalAssets] = useState<UploadedFile[]>([]);

    // Selected influencers from Smart Match
    const [selectedInfluencerIds, setSelectedInfluencerIds] = useState<number[]>([]);
    const [selectedInfluencers, setSelectedInfluencers] = useState<any[]>([]);

    // Platform fee (from settings - mock value)
    const PLATFORM_FEE_PERCENT = 10;

    // Load edit data if in edit mode
    useEffect(() => {
        if (isEditMode && editCampaignData) {
            setFormData({
                title: editCampaignData.title || '',
                description: editCampaignData.description || '',
                budget: editCampaignData.budget?.toString() || '',
                selectedPlatforms: editCampaignData.preferred_platforms?.split(',').filter(Boolean) || [],
                category: editCampaignData.category || '',
                requirements: editCampaignData.requirements || '',
                deliverables: editCampaignData.deliverables || '',
                application_deadline: editCampaignData.application_deadline || '',
                max_influencers: editCampaignData.max_influencers?.toString() || '1',
                is_public: editCampaignData.is_public ?? true,
                auto_accept: editCampaignData.auto_accept ?? false,
                brandName: '',
                brandWebsite: '',
                brandTagline: '',
                brandColors: '',
                productName: '',
                productDescription: '',
                callToAction: '',
                hashtagsToUse: '',
                mentionsRequired: '',
            });
            toast.success(`Editing campaign: ${editCampaignData.title}`);
        }
    }, [isEditMode, editCampaignData]);

    useEffect(() => {
        // Load pre-selected influencers from Smart Match
        const stored = localStorage.getItem('selectedInfluencers');
        if (stored) {
            try {
                const ids = JSON.parse(stored);
                setSelectedInfluencerIds(ids);
                // Load influencer details if available
                loadInfluencerDetails(ids);
            } catch (e) {
                console.error('Failed to parse selected influencers');
            }
        }
    }, []);

    const loadInfluencerDetails = async (ids: number[]) => {
        // Mock influencer data - in real app, fetch from API
        const mockInfluencers = ids.map(id => ({
            id,
            name: `Influencer ${id}`,
            email: `influencer${id}@example.com`,
            followers: Math.floor(Math.random() * 1000000),
            platform: 'instagram',
        }));
        setSelectedInfluencers(mockInfluencers);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const newValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
        setFormData(prev => ({ ...prev, [name]: newValue }));
    };

    const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        // Allow only numbers
        if (value === '' || /^\d+$/.test(value)) {
            setFormData(prev => ({ ...prev, budget: value }));
        }
    };

    const togglePlatform = (platformId: string) => {
        setFormData(prev => ({
            ...prev,
            selectedPlatforms: prev.selectedPlatforms.includes(platformId)
                ? prev.selectedPlatforms.filter(p => p !== platformId)
                : [...prev.selectedPlatforms, platformId]
        }));
    };

    // File upload handlers
    const handleFileUpload = (
        e: React.ChangeEvent<HTMLInputElement>,
        type: 'poster' | 'video' | 'logo' | 'asset'
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate video duration
        if (type === 'video') {
            if (!file.type.startsWith('video/')) {
                toast.error('Please upload a video file');
                return;
            }
            // Check video duration
            const videoEl = document.createElement('video');
            videoEl.preload = 'metadata';
            videoEl.onloadedmetadata = () => {
                URL.revokeObjectURL(videoEl.src);
                if (videoEl.duration > 60) {
                    toast.error('Video must not exceed 1 minute (60 seconds)');
                    return;
                }
                processFile(file, type);
            };
            videoEl.src = URL.createObjectURL(file);
            return;
        }

        // Validate image files
        if ((type === 'poster' || type === 'logo') && !file.type.startsWith('image/')) {
            toast.error('Please upload an image file');
            return;
        }

        processFile(file, type);
    };

    const processFile = (file: File, type: 'poster' | 'video' | 'logo' | 'asset') => {
        const preview = URL.createObjectURL(file);
        const uploadedFile: UploadedFile = {
            file,
            preview,
            type: file.type.startsWith('video/') ? 'video' : 'image',
            name: file.name,
        };

        switch (type) {
            case 'poster':
                poster && URL.revokeObjectURL(poster.preview);
                setPoster(uploadedFile);
                break;
            case 'video':
                video && URL.revokeObjectURL(video.preview);
                setVideo(uploadedFile);
                break;
            case 'logo':
                logo && URL.revokeObjectURL(logo.preview);
                setLogo(uploadedFile);
                break;
            case 'asset':
                setAdditionalAssets(prev => [...prev, uploadedFile]);
                break;
        }
        toast.success(`${file.name} uploaded successfully!`);
    };

    const removeFile = (type: 'poster' | 'video' | 'logo' | 'asset', index?: number) => {
        switch (type) {
            case 'poster':
                poster && URL.revokeObjectURL(poster.preview);
                setPoster(null);
                break;
            case 'video':
                video && URL.revokeObjectURL(video.preview);
                setVideo(null);
                break;
            case 'logo':
                logo && URL.revokeObjectURL(logo.preview);
                setLogo(null);
                break;
            case 'asset':
                if (index !== undefined) {
                    URL.revokeObjectURL(additionalAssets[index].preview);
                    setAdditionalAssets(prev => prev.filter((_, i) => i !== index));
                }
                break;
        }
    };

    const calculatePayment = () => {
        const budget = parseFloat(formData.budget) || 0;
        const platformFee = (budget * PLATFORM_FEE_PERCENT) / 100;
        const influencerPayment = budget - platformFee;
        return { budget, platformFee, influencerPayment };
    };

    const validateStep = (step: number): boolean => {
        switch (step) {
            case 1:
                if (!formData.title.trim() || formData.title.length < 5) {
                    toast.error('Campaign title must be at least 5 characters');
                    return false;
                }
                if (!formData.description.trim() || formData.description.length < 20) {
                    toast.error('Description must be at least 20 characters');
                    return false;
                }
                if (!formData.category) {
                    toast.error('Please select a category');
                    return false;
                }
                return true;
            case 2:
                if (formData.selectedPlatforms.length === 0) {
                    toast.error('Please select at least one platform');
                    return false;
                }
                return true;
            case 3:
                // Media upload is optional
                return true;
            case 4:
                if (!formData.budget || parseFloat(formData.budget) <= 0) {
                    toast.error('Please enter a valid budget');
                    return false;
                }
                if (parseFloat(formData.budget) < 1000) {
                    toast.error('Minimum budget is ₹1,000');
                    return false;
                }
                return true;
            case 5:
                return true;
            default:
                return true;
        }
    };

    const nextStep = () => {
        if (validateStep(currentStep)) {
            setCurrentStep(prev => Math.min(prev + 1, totalSteps));
        }
    };

    const prevStep = () => {
        setCurrentStep(prev => Math.max(prev - 1, 1));
    };

    const generateCampaignId = () => {
        const prefix = 'PLEIDESS';
        const timestamp = Date.now().toString(36).toUpperCase();
        const random = Math.random().toString(36).substring(2, 6).toUpperCase();
        return `${prefix}-${timestamp}-${random}`;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateStep(currentStep)) return;

        try {
            setLoading(true);

            const campaignId = generateCampaignId();

            const campaignData = {
                title: formData.title.trim(),
                description: formData.description.trim(),
                budget: parseFloat(formData.budget),
                category: formData.category || null,

                // New JSON fields mapping
                target_platforms: formData.selectedPlatforms,

                required_deliverables: {
                    requirements: formData.requirements || null,
                    deliverables: formData.deliverables || null,
                    mentionsRequired: formData.mentionsRequired || null,
                    hashtagsToUse: formData.hashtagsToUse || null,
                    callToAction: formData.callToAction || null
                },

                target_audience: {}, // Placeholder for now

                brand_assets: {
                    brandName: formData.brandName,
                    brandWebsite: formData.brandWebsite,
                    productName: formData.productName,
                    brandTagline: formData.brandTagline,
                    brandColors: formData.brandColors,
                    productDescription: formData.productDescription
                },

                start_date: new Date().toISOString().split('T')[0],
                end_date: formData.application_deadline
                    ? new Date(formData.application_deadline).toISOString().split('T')[0]
                    : null
            };

            console.log('Creating campaign with data:', campaignData);
            const response = await api.post('/campaigns', campaignData);
            const createdCampaign = response.data;

            // Automatically publish the campaign so it's visible to influencers
            try {
                await api.post(`/campaigns/${createdCampaign.id}/publish`);
                console.log('Campaign published successfully');
            } catch (publishErr) {
                console.log('Auto-publish skipped (might already be active):', publishErr);
            }

            // Upload media files if present
            if (poster || video || logo) {
                const formDataMedia = new FormData();
                if (poster) formDataMedia.append('poster', poster.file);
                if (video) formDataMedia.append('video', video.file);
                if (logo) formDataMedia.append('logo', logo.file);

                try {
                    await api.post(`/campaigns/${createdCampaign.id}/media`, formDataMedia, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                } catch (err) {
                    console.log('Media upload not implemented yet, skipping...');
                }
            }

            // Invite selected influencers
            if (selectedInfluencerIds.length > 0) {
                try {
                    await Promise.all(
                        selectedInfluencerIds.map(influencerId =>
                            api.post(`/campaigns/${createdCampaign.id}/invite/${influencerId}`)
                        )
                    );
                    toast.success(`Campaign invitation sent to ${selectedInfluencerIds.length} influencer(s)!`);
                } catch (err) {
                    console.log('Influencer invitation not implemented yet');
                }
            }

            // Clear selected influencers after campaign creation
            localStorage.removeItem('selectedInfluencers');

            toast.success(`Campaign created successfully! ID: ${campaignId} 🎉`);
            navigate('/dashboard');
        } catch (error: any) {
            console.log('Campaign creation error:', error);
            const detail = error.response?.data?.detail;
            if (Array.isArray(detail)) {
                toast.error(detail[0]?.msg || 'Validation error');
            } else {
                toast.error(detail || 'Failed to create campaign');
            }
        } finally {
            setLoading(false);
        }
    };

    const { budget, platformFee, influencerPayment } = calculatePayment();

    return (
        <div className="create-campaign-container">
            <div className="create-campaign-header">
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
                    <button className="btn-back" onClick={() => navigate(-1)} type="button">
                        ← {t('back') || 'Back'}
                    </button>
                </div>
                <h1>{isEditMode ? '✏️ Edit Campaign' : '🚀 ' + (t('createCampaign') || 'Create Campaign')}</h1>
                <p className="subtitle">
                    {t('createCampaignDesc') || 'Launch a new influencer marketing campaign'}
                </p>
            </div>

            {/* Progress Steps */}
            <div className="campaign-progress">
                <div className="progress-bar">
                    <div
                        className="progress-fill"
                        style={{ width: `${(currentStep / totalSteps) * 100}%` }}
                    />
                </div>
                <div className="progress-steps">
                    {[
                        { num: 1, label: 'Details', icon: '📋' },
                        { num: 2, label: 'Platforms', icon: '📱' },
                        { num: 3, label: 'Media', icon: '🎨' },
                        { num: 4, label: 'Budget', icon: '💰' },
                        { num: 5, label: 'Review', icon: '✅' },
                    ].map(step => (
                        <div
                            key={step.num}
                            className={`progress-step ${currentStep >= step.num ? 'active' : ''} ${currentStep === step.num ? 'current' : ''}`}
                            onClick={() => {
                                // Allow clicking on any completed step (steps <= currentStep)
                                if (step.num <= currentStep) {
                                    setCurrentStep(step.num);
                                }
                            }}
                            style={{ cursor: step.num <= currentStep ? 'pointer' : 'default' }}
                        >
                            <span className="step-icon">{step.icon}</span>
                            <span className="step-label">{step.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            <form onSubmit={handleSubmit} className="campaign-form">
                {/* Step 1: Campaign Details */}
                {currentStep === 1 && (
                    <div className="form-section animate-slide-in">
                        <h2>📋 Campaign Details</h2>
                        <p className="section-desc">Tell us about your campaign</p>

                        <div className="form-group">
                            <label className="input-label">Campaign Title *</label>
                            <input
                                type="text"
                                name="title"
                                className="input"
                                placeholder="e.g., Summer Fashion Collection Launch"
                                value={formData.title}
                                onChange={handleChange}
                                disabled={loading}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="input-label">Description *</label>
                            <textarea
                                name="description"
                                className="textarea"
                                placeholder="Describe your campaign goals, target audience, and what you're looking for..."
                                value={formData.description}
                                onChange={handleChange}
                                disabled={loading}
                                rows={4}
                            />
                        </div>

                        <div className="form-group">
                            <label className="input-label">Category *</label>
                            <select
                                name="category"
                                className="select"
                                value={formData.category}
                                onChange={handleChange}
                                disabled={loading}
                                required
                            >
                                <option value="">Select a category...</option>
                                {CATEGORIES.map(cat => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.icon} {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="input-label">Campaign Requirements</label>
                            <textarea
                                name="requirements"
                                className="textarea"
                                placeholder="List specific requirements:&#10;• Minimum 10K followers&#10;• Must create 2 posts + 3 stories&#10;• Include product tags and hashtags"
                                value={formData.requirements}
                                onChange={handleChange}
                                disabled={loading}
                                rows={4}
                            />
                        </div>
                    </div>
                )}

                {/* Step 2: Platform Selection */}
                {currentStep === 2 && (
                    <div className="form-section animate-slide-in">
                        <h2>📱 Target Platforms</h2>
                        <p className="section-desc">Select the platforms where you want influencers to post</p>

                        <div className="platform-grid">
                            {PLATFORMS.map(platform => (
                                <button
                                    key={platform.id}
                                    type="button"
                                    className={`platform-card ${formData.selectedPlatforms.includes(platform.id) ? 'selected' : ''}`}
                                    onClick={() => togglePlatform(platform.id)}
                                    style={{ '--platform-color': platform.color } as React.CSSProperties}
                                >
                                    <span className="platform-icon">{platform.icon}</span>
                                    <span className="platform-name">{platform.name}</span>
                                    <span className="platform-check">
                                        {formData.selectedPlatforms.includes(platform.id) ? '✓' : ''}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <div className="selected-platforms-summary">
                            <p>
                                Selected: <strong>{formData.selectedPlatforms.length}</strong> platform(s)
                            </p>
                        </div>
                    </div>
                )}

                {/* Step 3: Media Upload */}
                {currentStep === 3 && (
                    <div className="form-section animate-slide-in">
                        <h2>🎨 Campaign Media</h2>
                        <p className="section-desc">Upload your ad creatives and brand assets</p>

                        <div className="media-upload-grid">
                            {/* Poster/Image Upload */}
                            <div className="upload-card">
                                <h3>📸 Campaign Poster</h3>
                                <p className="upload-desc">Upload the main image for your campaign</p>
                                <input
                                    ref={posterInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'poster')}
                                    hidden
                                />
                                {poster ? (
                                    <div className="upload-preview">
                                        <img src={poster.preview} alt="Poster preview" />
                                        <button
                                            type="button"
                                            className="remove-btn"
                                            onClick={() => removeFile('poster')}
                                        >
                                            ✕
                                        </button>
                                        <span className="file-name">{poster.name}</span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="upload-btn"
                                        onClick={() => posterInputRef.current?.click()}
                                    >
                                        <span className="upload-icon">📤</span>
                                        <span>Click to upload image</span>
                                    </button>
                                )}
                            </div>

                            {/* Video Upload */}
                            <div className="upload-card">
                                <h3>🎬 Campaign Video</h3>
                                <p className="upload-desc">Upload video (max 1 minute)</p>
                                <input
                                    ref={videoInputRef}
                                    type="file"
                                    accept="video/*"
                                    onChange={(e) => handleFileUpload(e, 'video')}
                                    hidden
                                />
                                {video ? (
                                    <div className="upload-preview video-preview">
                                        <video src={video.preview} controls />
                                        <button
                                            type="button"
                                            className="remove-btn"
                                            onClick={() => removeFile('video')}
                                        >
                                            ✕
                                        </button>
                                        <span className="file-name">{video.name}</span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="upload-btn"
                                        onClick={() => videoInputRef.current?.click()}
                                    >
                                        <span className="upload-icon">🎥</span>
                                        <span>Click to upload video</span>
                                        <span className="upload-hint">Max 1 minute</span>
                                    </button>
                                )}
                            </div>

                            {/* Logo Upload */}
                            <div className="upload-card">
                                <h3>🏢 Brand Logo</h3>
                                <p className="upload-desc">Logo for influencer to add in their content</p>
                                <input
                                    ref={logoInputRef}
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleFileUpload(e, 'logo')}
                                    hidden
                                />
                                {logo ? (
                                    <div className="upload-preview logo-preview">
                                        <img src={logo.preview} alt="Logo preview" />
                                        <button
                                            type="button"
                                            className="remove-btn"
                                            onClick={() => removeFile('logo')}
                                        >
                                            ✕
                                        </button>
                                        <span className="file-name">{logo.name}</span>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="upload-btn"
                                        onClick={() => logoInputRef.current?.click()}
                                    >
                                        <span className="upload-icon">🏷️</span>
                                        <span>Click to upload logo</span>
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Business Details */}
                        <div className="business-details-section">
                            <h3>📝 Brand Information (for influencers)</h3>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="input-label">Brand Name</label>
                                    <input
                                        type="text"
                                        name="brandName"
                                        className="input"
                                        placeholder="Your brand name"
                                        value={formData.brandName}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="input-label">Website</label>
                                    <input
                                        type="url"
                                        name="brandWebsite"
                                        className="input"
                                        placeholder="https://yourbrand.com"
                                        value={formData.brandWebsite}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="input-label">Product/Service Name</label>
                                    <input
                                        type="text"
                                        name="productName"
                                        className="input"
                                        placeholder="Product or service to promote"
                                        value={formData.productName}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="input-label">Call-to-Action</label>
                                    <input
                                        type="text"
                                        name="callToAction"
                                        className="input"
                                        placeholder='e.g., "Shop Now", "Link in Bio"'
                                        value={formData.callToAction}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="input-label">Hashtags to Use</label>
                                    <input
                                        type="text"
                                        name="hashtagsToUse"
                                        className="input"
                                        placeholder="#YourBrand #Campaign2024"
                                        value={formData.hashtagsToUse}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="input-label">Required Mentions</label>
                                    <input
                                        type="text"
                                        name="mentionsRequired"
                                        className="input"
                                        placeholder="@yourbrand @yourproduct"
                                        value={formData.mentionsRequired}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 4: Budget & Timeline */}
                {currentStep === 4 && (
                    <div className="form-section animate-slide-in">
                        <h2>💰 Budget & Timeline</h2>
                        <p className="section-desc">Set your campaign budget and schedule</p>

                        <div className="budget-card">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="input-label">Total Campaign Budget (₹) *</label>
                                    <input
                                        type="text"
                                        name="budget"
                                        className="input input-lg"
                                        placeholder="50000"
                                        value={formData.budget}
                                        onChange={handleBudgetChange}
                                        disabled={loading}
                                        pattern="[0-9]*"
                                        inputMode="numeric"
                                        required
                                    />
                                    <span className="input-hint">Minimum ₹1,000</span>
                                </div>

                                <div className="form-group">
                                    <label className="input-label">Number of Influencers</label>
                                    <input
                                        type="number"
                                        name="max_influencers"
                                        className="input"
                                        placeholder="1"
                                        value={formData.max_influencers}
                                        onChange={handleChange}
                                        disabled={loading}
                                        min="1"
                                        max="100"
                                    />
                                </div>
                            </div>

                            {/* Payment Breakdown */}
                            {budget > 0 && (
                                <div className="payment-breakdown">
                                    <h4>💳 Payment Breakdown</h4>
                                    <div className="breakdown-row">
                                        <span>Campaign Budget</span>
                                        <span>₹{budget.toLocaleString('en-IN')}</span>
                                    </div>
                                    <div className="breakdown-row fee">
                                        <span>Platform Fee ({PLATFORM_FEE_PERCENT}%)</span>
                                        <span>-₹{platformFee.toLocaleString('en-IN')}</span>
                                    </div>
                                    <div className="breakdown-row total">
                                        <span>Influencer Receives</span>
                                        <span>₹{influencerPayment.toLocaleString('en-IN')}</span>
                                    </div>
                                    <p className="breakdown-note">
                                        💡 Payment is held in escrow until the influencer completes the campaign
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="input-label">Application Deadline</label>
                                <input
                                    type="date"
                                    name="application_deadline"
                                    className="input"
                                    value={formData.application_deadline}
                                    onChange={handleChange}
                                    disabled={loading}
                                    min={new Date().toISOString().split('T')[0]}
                                />
                            </div>
                        </div>

                        <div className="form-group checkbox-group">
                            <label className="checkbox-label">
                                <input
                                    type="checkbox"
                                    name="is_public"
                                    checked={formData.is_public}
                                    onChange={handleChange}
                                />
                                <span className="checkmark">✓</span>
                                Make campaign public (visible to all influencers)
                            </label>
                        </div>
                    </div>
                )}

                {/* Step 5: Review & Submit */}
                {currentStep === 5 && (
                    <div className="form-section animate-slide-in">
                        <h2>✅ Review Your Campaign</h2>
                        <p className="section-desc">Make sure everything looks good before launching</p>

                        <div className="review-grid">
                            <div className="review-card">
                                <h4>📋 Campaign Details</h4>
                                <div className="review-item">
                                    <span className="label">Title:</span>
                                    <span className="value">{formData.title || '-'}</span>
                                </div>
                                <div className="review-item">
                                    <span className="label">Category:</span>
                                    <span className="value">
                                        {CATEGORIES.find(c => c.id === formData.category)?.name || '-'}
                                    </span>
                                </div>
                                <div className="review-item">
                                    <span className="label">Description:</span>
                                    <span className="value desc">{formData.description || '-'}</span>
                                </div>
                            </div>

                            <div className="review-card">
                                <h4>📱 Platforms</h4>
                                <div className="platforms-list">
                                    {formData.selectedPlatforms.map(pId => {
                                        const p = PLATFORMS.find(pl => pl.id === pId);
                                        return p ? (
                                            <span key={pId} className="platform-tag">
                                                {p.icon} {p.name}
                                            </span>
                                        ) : null;
                                    })}
                                </div>
                            </div>

                            <div className="review-card">
                                <h4>🎨 Media</h4>
                                <div className="media-summary">
                                    <span className={poster ? 'uploaded' : ''}>
                                        📸 Poster: {poster ? '✓ Uploaded' : 'Not uploaded'}
                                    </span>
                                    <span className={video ? 'uploaded' : ''}>
                                        🎬 Video: {video ? '✓ Uploaded' : 'Not uploaded'}
                                    </span>
                                    <span className={logo ? 'uploaded' : ''}>
                                        🏢 Logo: {logo ? '✓ Uploaded' : 'Not uploaded'}
                                    </span>
                                </div>
                            </div>

                            <div className="review-card highlight">
                                <h4>💰 Budget Summary</h4>
                                <div className="budget-summary">
                                    <div className="summary-row">
                                        <span>Total Budget:</span>
                                        <span className="amount">₹{budget.toLocaleString('en-IN')}</span>
                                    </div>
                                    <div className="summary-row">
                                        <span>Platform Fee ({PLATFORM_FEE_PERCENT}%):</span>
                                        <span className="fee">-₹{platformFee.toLocaleString('en-IN')}</span>
                                    </div>
                                    <div className="summary-row total">
                                        <span>Influencer Payment:</span>
                                        <span className="influencer-amount">
                                            ₹{influencerPayment.toLocaleString('en-IN')}
                                        </span>
                                    </div>
                                    <div className="summary-row">
                                        <span>Influencers:</span>
                                        <span>{formData.max_influencers}</span>
                                    </div>
                                </div>
                            </div>

                            {selectedInfluencers.length > 0 && (
                                <div className="review-card">
                                    <h4>👥 Selected Influencers</h4>
                                    <div className="influencers-list">
                                        {selectedInfluencers.map(inf => (
                                            <div key={inf.id} className="influencer-item">
                                                <span className="inf-name">{inf.name}</span>
                                                <span className="inf-followers">
                                                    {(inf.followers / 1000).toFixed(1)}K followers
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="invite-note">
                                        📨 These influencers will receive a campaign invitation
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="launch-notice">
                            <p>🚀 Ready to launch your campaign?</p>
                            <span>Once created, the campaign will be visible to influencers and they can apply.</span>
                        </div>
                    </div>
                )}

                {/* Navigation Buttons */}
                <div className="form-actions">
                    {currentStep > 1 && (
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={prevStep}
                            disabled={loading}
                        >
                            ← Previous
                        </button>
                    )}

                    {currentStep === 1 && (
                        <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => navigate('/dashboard')}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                    )}

                    {currentStep < totalSteps ? (
                        <button
                            type="button"
                            className="btn btn-primary btn-lg"
                            onClick={nextStep}
                            disabled={loading}
                        >
                            Next →
                        </button>
                    ) : (
                        <button
                            type="submit"
                            className="btn btn-primary btn-lg launch-btn"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                                    Creating...
                                </>
                            ) : (
                                <>🚀 Launch Campaign</>
                            )}
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
};

export default CreateCampaign;
