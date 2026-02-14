import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';

interface MyCampaign {
    id: number;
    campaign_id: number;
    campaign_title: string;
    campaign_description?: string;
    campaign_budget?: number;
    campaign_category?: string;
    status: string;
    agreed_price: number;
    application_message: string;
    created_at: string;
    accepted_at?: string;
    content_upload_start?: string;
    content_upload_end?: string;
    // Advertiser-specific
    total_applications?: number;
    selected_influencers?: number;
}

interface ProofSubmission {
    platform: string;
    post_url: string;
    caption: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
}

const MyCampaigns = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [campaigns, setCampaigns] = useState<MyCampaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedCampaign, setSelectedCampaign] = useState<MyCampaign | null>(null);
    const [showProofModal, setShowProofModal] = useState(false);
    const [proofData, setProofData] = useState<ProofSubmission>({
        platform: 'instagram',
        post_url: '',
        caption: '',
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0
    });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (user) {
            loadMyCampaigns();
        }
    }, [user]);

    const loadMyCampaigns = async () => {
        if (!user) return; // Don't load if user not available yet

        try {
            setLoading(true);

            if (user.role === 'advertiser') {
                // Advertisers see campaigns they created
                const response = await api.get('/campaigns');
                const campaignList = response.campaigns || response || [];
                // Transform to match MyCampaign interface
                const transformed = campaignList.map((c: any) => ({
                    id: c.id,
                    campaign_id: c.id,
                    campaign_title: c.title,
                    campaign_description: c.description,
                    campaign_budget: c.budget,
                    campaign_category: c.category,
                    status: c.status,
                    agreed_price: c.budget,
                    application_message: '',
                    created_at: c.created_at,
                    total_applications: c.total_applications || 0,
                    selected_influencers: c.selected_influencers || 0
                }));
                setCampaigns(transformed);
            } else if (user.role === 'influencer') {
                // Influencers see campaigns they've applied to
                const response = await api.get('/my-campaigns');
                setCampaigns(Array.isArray(response) ? response : response.campaigns || []);
            }
        } catch (error) {
            console.error('Failed to load campaigns', error);
            toast.error('Could not load your campaigns');
        } finally {
            setLoading(false);
        }
    };

    const openProofModal = (campaign: MyCampaign) => {
        setSelectedCampaign(campaign);
        setProofData({
            platform: 'instagram',
            post_url: '',
            caption: '',
            views: 0,
            likes: 0,
            comments: 0,
            shares: 0
        });
        setShowProofModal(true);
    };

    const submitProof = async () => {
        if (!selectedCampaign) return;

        if (!proofData.post_url.trim()) {
            toast.error('Please enter the post URL');
            return;
        }

        if (!proofData.post_url.startsWith('http')) {
            toast.error('Please enter a valid URL starting with http');
            return;
        }

        setSubmitting(true);
        try {
            await api.post(`/campaigns/${selectedCampaign.campaign_id}/proof`, {
                ...proofData,
                posted_at: new Date().toISOString()
            });
            toast.success('Proof submitted successfully!');
            setShowProofModal(false);
            loadMyCampaigns();
        } catch (error: any) {
            console.error('Failed to submit proof', error);
            const errorMsg = error.response?.data?.detail || 'Failed to submit proof';
            toast.error(typeof errorMsg === 'string' ? errorMsg : 'Submission failed');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const statusColors: Record<string, string> = {
            applied: '#f39c12',
            invited: '#3498db',
            accepted: '#27ae60',
            active: '#2ecc71',
            submitted: '#9b59b6',
            completed: '#1abc9c',
            rejected: '#e74c3c'
        };
        return (
            <span style={{
                background: statusColors[status] || '#95a5a6',
                color: 'white',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '0.85rem',
                fontWeight: '500'
            }}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </span>
        );
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            {/* Header with Logo and Back Button */}
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1rem 0',
                marginBottom: '1rem',
                borderBottom: '1px solid var(--border-color)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
                    onClick={() => navigate('/')}>
                    <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                    <span className="gradient-text" style={{ fontWeight: '700', fontSize: '1.25rem' }}>Pleiadess</span>
                </div>
                <button className="btn-back" onClick={() => navigate(-1)} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    background: 'var(--surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    color: 'var(--text-primary)'
                }}>
                    ← Back
                </button>
            </header>

            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="gradient-text">My Campaigns</h1>
                <div className="d-flex gap-2">
                    {user?.role === 'influencer' && (
                        <button className="btn btn-primary" onClick={() => navigate('/browse-campaigns')}>
                            🔍 Browse Opportunities
                        </button>
                    )}
                    {user?.role === 'advertiser' && (
                        <button className="btn btn-primary" onClick={() => navigate('/create-campaign')}>
                            ➕ Create Campaign
                        </button>
                    )}
                    <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>
                        Dashboard
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-center p-5">
                    <div className="spinner"></div>
                    <p>Loading your campaigns...</p>
                </div>
            ) : campaigns.length === 0 ? (
                <div className="text-center p-5">
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📭</div>
                    <h3>No campaigns yet</h3>
                    {user?.role === 'influencer' ? (
                        <>
                            <p>Apply to campaigns to see them here!</p>
                            <button className="btn btn-primary mt-3" onClick={() => navigate('/browse-campaigns')}>
                                Browse Opportunities
                            </button>
                        </>
                    ) : (
                        <>
                            <p>Create your first campaign to get started!</p>
                            <button className="btn btn-primary mt-3" onClick={() => navigate('/create-campaign')}>
                                Create Campaign
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {campaigns.map(campaign => (
                        <div key={campaign.id} className="card" style={{
                            padding: '1.5rem',
                            borderRadius: '12px',
                            border: '1px solid var(--border-color)',
                            background: 'var(--surface)'
                        }}>
                            <div className="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <h3
                                        onClick={() => navigate(`/campaign/${campaign.campaign_id}`)}
                                        style={{ margin: 0, cursor: 'pointer', color: 'var(--primary-color)' }}
                                    >
                                        {campaign.campaign_title || `Campaign #${campaign.campaign_id}`}
                                    </h3>
                                    <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0' }}>
                                        {user?.role === 'advertiser' ? 'Created' : 'Applied'}: {new Date(campaign.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                                {getStatusBadge(campaign.status)}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                                {user?.role === 'advertiser' ? (
                                    <>
                                        <div>
                                            <span style={{ color: 'var(--text-secondary)' }}>💰 Budget</span>
                                            <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0.25rem 0' }}>
                                                ₹{(campaign.campaign_budget || campaign.agreed_price || 0).toLocaleString()}
                                            </p>
                                        </div>
                                        <div>
                                            <span style={{ color: 'var(--text-secondary)' }}>📩 Applications</span>
                                            <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0.25rem 0' }}>
                                                {campaign.total_applications || 0}
                                            </p>
                                        </div>
                                        <div>
                                            <span style={{ color: 'var(--text-secondary)' }}>✅ Selected</span>
                                            <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0.25rem 0' }}>
                                                {campaign.selected_influencers || 0}
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <span style={{ color: 'var(--text-secondary)' }}>💰 Agreed Price</span>
                                            <p style={{ fontSize: '1.2rem', fontWeight: '600', margin: '0.25rem 0' }}>
                                                ₹{(campaign.agreed_price || 0).toLocaleString()}
                                            </p>
                                        </div>
                                        {campaign.accepted_at && (
                                            <div>
                                                <span style={{ color: 'var(--text-secondary)' }}>✅ Accepted</span>
                                                <p style={{ margin: '0.25rem 0' }}>
                                                    {new Date(campaign.accepted_at).toLocaleDateString()}
                                                </p>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {user?.role === 'influencer' && campaign.application_message && (
                                <div style={{
                                    background: 'var(--bg-primary)',
                                    padding: '1rem',
                                    borderRadius: '8px',
                                    marginBottom: '1rem'
                                }}>
                                    <strong>Your Application:</strong>
                                    <p style={{ margin: '0.5rem 0 0', color: 'var(--text-secondary)' }}>
                                        {campaign.application_message}
                                    </p>
                                </div>
                            )}

                            <div className="d-flex gap-2">
                                <button
                                    className="btn btn-outline"
                                    onClick={() => navigate(`/campaign/${campaign.campaign_id}`)}
                                >
                                    👁️ View Details
                                </button>
                                {['accepted', 'active', 'in_progress'].includes(campaign.status) && (
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => openProofModal(campaign)}
                                    >
                                        📤 Upload Proof
                                    </button>
                                )}
                                {campaign.status === 'submitted' && (
                                    <span style={{ padding: '0.5rem 1rem', background: '#9b59b6', color: 'white', borderRadius: '8px' }}>
                                        ⏳ Awaiting Review
                                    </span>
                                )}
                                {campaign.status === 'completed' && (
                                    <span style={{ padding: '0.5rem 1rem', background: '#1abc9c', color: 'white', borderRadius: '8px' }}>
                                        ✅ Completed - Payment Processing
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Proof Upload Modal */}
            {showProofModal && selectedCampaign && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'var(--surface)',
                        padding: '2rem',
                        borderRadius: '16px',
                        width: '90%',
                        maxWidth: '500px',
                        maxHeight: '90vh',
                        overflow: 'auto'
                    }}>
                        <h2 style={{ marginTop: 0 }}>📤 Upload Proof of Post</h2>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            Submit your content proof for: <strong>{selectedCampaign.campaign_title}</strong>
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    Platform *
                                </label>
                                <select
                                    value={proofData.platform}
                                    onChange={e => setProofData({ ...proofData, platform: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)'
                                    }}
                                >
                                    <option value="instagram">📸 Instagram</option>
                                    <option value="youtube">📺 YouTube</option>
                                    <option value="tiktok">🎵 TikTok</option>
                                    <option value="twitter">🐦 Twitter/X</option>
                                    <option value="facebook">👤 Facebook</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    Post URL *
                                </label>
                                <input
                                    type="url"
                                    placeholder="https://www.instagram.com/p/..."
                                    value={proofData.post_url}
                                    onChange={e => setProofData({ ...proofData, post_url: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    Caption Used
                                </label>
                                <textarea
                                    placeholder="The caption you used in your post..."
                                    value={proofData.caption}
                                    onChange={e => setProofData({ ...proofData, caption: e.target.value })}
                                    rows={3}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    📊 Initial Metrics (Optional)
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                    <input
                                        type="number"
                                        placeholder="Views"
                                        value={proofData.views || ''}
                                        onChange={e => setProofData({ ...proofData, views: parseInt(e.target.value) || 0 })}
                                        style={{
                                            padding: '0.5rem',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)'
                                        }}
                                    />
                                    <input
                                        type="number"
                                        placeholder="Likes"
                                        value={proofData.likes || ''}
                                        onChange={e => setProofData({ ...proofData, likes: parseInt(e.target.value) || 0 })}
                                        style={{
                                            padding: '0.5rem',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)'
                                        }}
                                    />
                                    <input
                                        type="number"
                                        placeholder="Comments"
                                        value={proofData.comments || ''}
                                        onChange={e => setProofData({ ...proofData, comments: parseInt(e.target.value) || 0 })}
                                        style={{
                                            padding: '0.5rem',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)'
                                        }}
                                    />
                                    <input
                                        type="number"
                                        placeholder="Shares"
                                        value={proofData.shares || ''}
                                        onChange={e => setProofData({ ...proofData, shares: parseInt(e.target.value) || 0 })}
                                        style={{
                                            padding: '0.5rem',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)'
                                        }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="d-flex gap-2 mt-4">
                            <button
                                className="btn btn-outline"
                                onClick={() => setShowProofModal(false)}
                                disabled={submitting}
                                style={{ flex: 1 }}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn btn-primary"
                                onClick={submitProof}
                                disabled={submitting}
                                style={{ flex: 1 }}
                            >
                                {submitting ? 'Submitting...' : '✅ Submit Proof'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MyCampaigns;
