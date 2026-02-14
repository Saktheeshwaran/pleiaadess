import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import api from '../services/api';

interface Campaign {
    id: number;
    title: string;
    description: string;
    budget: number;
    status: string;
    category: string;
    start_date: string;
    end_date: string;
    advertiser_id: number;
    required_deliverables: any;
    campaign_poster_url?: string;
    // Advertiser-specific fields
    applicant_count?: number;
    accepted_count?: number;
    selected_influencers?: number;
}

interface Applicant {
    id: number;
    influencer_id: number;
    influencer_name: string;
    influencer_email: string;
    status: string;
    agreed_price: number;
    application_message?: string;
    payment_status?: string;
}

const BrowseCampaigns = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCampaign, setSelectedCampaign] = useState<number | null>(null);
    const [applicants, setApplicants] = useState<Applicant[]>([]);
    const [loadingApplicants, setLoadingApplicants] = useState(false);

    const isAdvertiser = user?.role === 'advertiser';

    useEffect(() => {
        loadCampaigns();
    }, []);

    const loadCampaigns = async () => {
        try {
            setLoading(true);
            const response = await api.get('/campaigns');
            let campaignList: Campaign[] = [];

            if (response && response.campaigns) {
                campaignList = response.campaigns;
            } else if (Array.isArray(response)) {
                campaignList = response;
            }

            // For advertisers, fetch applicant counts for each campaign
            if (isAdvertiser && campaignList.length > 0) {
                const enrichedCampaigns = await Promise.all(
                    campaignList.map(async (campaign) => {
                        try {
                            const applicantsData = await api.get(`/campaigns/${campaign.id}/applicants`);
                            const applicantsList = Array.isArray(applicantsData) ? applicantsData : [];
                            return {
                                ...campaign,
                                applicant_count: applicantsList.length,
                                accepted_count: applicantsList.filter((a: any) =>
                                    a.status === 'accepted' || a.status === 'active' || a.status === 'completed'
                                ).length
                            };
                        } catch {
                            return campaign;
                        }
                    })
                );
                setCampaigns(enrichedCampaigns);
            } else {
                setCampaigns(campaignList);
            }

            console.log('Campaigns loaded:', campaignList);
        } catch (error) {
            console.error('Failed to load campaigns', error);
            toast.error('Could not load campaigns. Please check console.');
        } finally {
            setLoading(false);
        }
    };

    const loadApplicants = async (campaignId: number) => {
        try {
            setLoadingApplicants(true);
            setSelectedCampaign(campaignId);
            const response = await api.get(`/campaigns/${campaignId}/applicants`);
            setApplicants(Array.isArray(response) ? response : []);
        } catch (error) {
            console.error('Failed to load applicants', error);
            toast.error('Could not load applicants');
        } finally {
            setLoadingApplicants(false);
        }
    };

    const handlePay = async (campaignId: number, influencerId: number, amount: number) => {
        if (!confirm(`Are you sure you want to pay ₹${amount.toLocaleString()} to escrow? This will allow the influencer to start working.`)) return;

        try {
            toast.loading('Processing payment...', { id: 'payment' });
            await api.post(`/campaigns/${campaignId}/influencer/${influencerId}/pay`);
            toast.success('Payment held in escrow! Influencer is now active.', { id: 'payment' });
            // Refresh applicants and counts
            loadApplicants(campaignId);
            loadCampaigns();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || 'Failed to process payment', { id: 'payment' });
        }
    };

    const handleApply = async (campaign: Campaign) => {
        console.log('handleApply called for campaign:', campaign.id, campaign.title);
        console.log('Current user:', user);
        console.log('User role:', user?.role);

        if (!user) {
            toast.error('Please log in to apply');
            navigate('/login');
            return;
        }

        if (user?.role !== 'influencer') {
            toast.error('Only influencers can apply');
            return;
        }

        const message = window.prompt("Why are you a good fit?", "I'd love to work on this campaign!");
        if (!message) {
            console.log('User cancelled message prompt');
            return;
        }

        const priceStr = window.prompt("Your proposed price (INR):", campaign.budget.toString());
        if (!priceStr) {
            console.log('User cancelled price prompt');
            return;
        }
        const price = parseFloat(priceStr);
        if (isNaN(price)) {
            toast.error("Invalid price");
            return;
        }

        try {
            console.log('Sending apply request...');
            await api.post(`/campaigns/${campaign.id}/apply`, {
                application_message: message,
                proposed_price: price,
                proposed_content: "Will verify later"
            });
            toast.success('Applied successfully! Check your invitations.');
            navigate('/campaign-invitations');
        } catch (error: any) {
            console.error('Apply error:', error);
            const errorData = error.response?.data;
            let errorMessage = 'Failed to apply';
            if (typeof errorData === 'string') {
                errorMessage = errorData;
            } else if (errorData?.detail) {
                if (typeof errorData.detail === 'string') {
                    errorMessage = errorData.detail;
                } else if (Array.isArray(errorData.detail)) {
                    errorMessage = errorData.detail.map((e: any) => e.msg).join(', ');
                }
            }
            toast.error(errorMessage);
        }
    };


    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return '#10B981';
            case 'draft': return '#6B7280';
            case 'completed': return '#3B82F6';
            case 'paused': return '#F59E0B';
            default: return '#8B5CF6';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'active': return '🟢 Active';
            case 'draft': return '📝 Draft';
            case 'completed': return '✅ Completed';
            case 'paused': return '⏸️ Paused';
            default: return status;
        }
    };

    const filteredCampaigns = campaigns.filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.category?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="container browse-page" style={{ padding: '2rem 0' }}>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="gradient-text">
                    {isAdvertiser ? '📋 My Campaigns' : '🔍 Browse Opportunities'}
                </h1>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    {isAdvertiser && (
                        <button className="btn btn-primary" onClick={() => navigate('/create-campaign')}>
                            ➕ Create Campaign
                        </button>
                    )}
                    <div className="nav-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                        <img src="/logo.png" alt="Pleiadess" className="logo-img" style={{ height: '64px' }} />
                        <span className="gradient-text">Pleiadess</span>
                    </div>
                    <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
                </div>
            </div>

            {isAdvertiser && (
                <div className="info-banner" style={{
                    background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(59, 130, 246, 0.1) 100%)',
                    border: '1px solid rgba(139, 92, 246, 0.2)',
                    borderRadius: '12px',
                    padding: '1rem 1.5rem',
                    marginBottom: '2rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem'
                }}>
                    <span style={{ fontSize: '1.5rem' }}>💡</span>
                    <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                        Manage your campaigns here. Click on a campaign to view applicants and assigned influencers.
                        Use <strong>Find Influencers</strong> to search and invite creators to your campaigns.
                    </p>
                </div>
            )}

            <div className="search-bar mb-4">
                <input
                    type="text"
                    placeholder={isAdvertiser ? "Search your campaigns..." : "Search campaigns by title, category..."}
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="form-control"
                    style={{ padding: '1rem', fontSize: '1.1rem', borderRadius: '8px', border: '1px solid var(--border-color)', width: '100%', background: 'var(--surface)', color: 'var(--text-primary)' }}
                />
            </div>

            {loading ? (
                <div className="text-center p-5">Loading campaigns...</div>
            ) : (
                <div className="campaigns-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '2rem' }}>
                    {filteredCampaigns.length > 0 ? (
                        filteredCampaigns.map(campaign => (
                            <div key={campaign.id} className="card campaign-card" style={{
                                padding: '1.5rem',
                                borderRadius: '12px',
                                border: selectedCampaign === campaign.id ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                                background: 'var(--surface)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '1rem',
                                transition: 'transform 0.2s, border-color 0.2s'
                            }}>
                                <div className="d-flex justify-content-between align-items-start">
                                    <h3 style={{ margin: 0, fontSize: '1.3rem' }}>{campaign.title}</h3>
                                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        <span className="badge badge-secondary">{campaign.category || 'General'}</span>
                                        {isAdvertiser && (
                                            <span style={{
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                fontWeight: '600',
                                                background: `${getStatusColor(campaign.status)}20`,
                                                color: getStatusColor(campaign.status),
                                                border: `1px solid ${getStatusColor(campaign.status)}40`
                                            }}>
                                                {getStatusLabel(campaign.status)}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <p style={{ color: 'var(--text-secondary)', flex: 1 }}>
                                    {campaign.description.length > 120
                                        ? campaign.description.substring(0, 120) + '...'
                                        : campaign.description}
                                </p>

                                <div className="campaign-meta" style={{ display: 'flex', gap: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                                    <span>💰 Budget: ₹{campaign.budget.toLocaleString()}</span>
                                    <span>📅 {campaign.end_date ? new Date(campaign.end_date).toLocaleDateString() : 'N/A'}</span>
                                </div>

                                {/* Advertiser: Show applicant/assigned counts */}
                                {isAdvertiser && (
                                    <div style={{
                                        display: 'flex',
                                        gap: '1rem',
                                        padding: '0.75rem 1rem',
                                        background: 'rgba(255,255,255,0.03)',
                                        borderRadius: '8px',
                                        fontSize: '0.9rem'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <span style={{ fontSize: '1.2rem' }}>📩</span>
                                            <span><strong>{campaign.applicant_count || 0}</strong> Applicants</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <span style={{ fontSize: '1.2rem' }}>✅</span>
                                            <span><strong>{campaign.accepted_count || 0}</strong> Accepted</span>
                                        </div>
                                    </div>
                                )}

                                <div className="campaign-card-buttons" style={{
                                    marginTop: 'auto',
                                    position: 'relative',
                                    zIndex: 100,
                                    display: 'flex',
                                    gap: '0.75rem',
                                    pointerEvents: 'auto'
                                }}>
                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{
                                            flex: 1,
                                            cursor: 'pointer',
                                            position: 'relative',
                                            zIndex: 101,
                                            pointerEvents: 'auto'
                                        }}
                                        onClick={(e: React.MouseEvent) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            console.log('Details button clicked for campaign:', campaign.id);
                                            toast.loading('Loading campaign details...', { id: 'details-loading', duration: 1000 });
                                            navigate(`/campaign/${campaign.id}`);
                                        }}
                                    >
                                        Details
                                    </button>
                                    {isAdvertiser ? (
                                        <button
                                            type="button"
                                            className="btn btn-primary"
                                            style={{
                                                flex: 1,
                                                position: 'relative',
                                                zIndex: 101,
                                                pointerEvents: 'auto'
                                            }}
                                            onClick={(e: React.MouseEvent) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                loadApplicants(campaign.id);
                                            }}
                                        >
                                            👥 View Applicants
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="btn btn-primary"
                                            style={{
                                                flex: 1,
                                                cursor: 'pointer',
                                                position: 'relative',
                                                zIndex: 101,
                                                pointerEvents: 'auto'
                                            }}
                                            onClick={(e: React.MouseEvent) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                console.log('Apply Now clicked for campaign:', campaign.id);
                                                handleApply(campaign);
                                            }}
                                        >
                                            Apply Now
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="col-12 text-center p-5">
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
                            <h3>{isAdvertiser ? 'No campaigns yet' : 'No open campaigns found'}</h3>
                            <p>{isAdvertiser ? 'Create your first campaign to get started!' : 'Check back later for new opportunities!'}</p>
                            {isAdvertiser && (
                                <button className="btn btn-primary" onClick={() => navigate('/create-campaign')}>
                                    ➕ Create Campaign
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Applicants Modal for Advertisers */}
            {selectedCampaign && isAdvertiser && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.8)',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    zIndex: 1000,
                    padding: '2rem'
                }} onClick={() => setSelectedCampaign(null)}>
                    <div style={{
                        background: 'var(--surface)',
                        borderRadius: '16px',
                        padding: '2rem',
                        maxWidth: '700px',
                        width: '100%',
                        maxHeight: '80vh',
                        overflow: 'auto',
                        border: '1px solid var(--border-color)'
                    }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h2 style={{ margin: 0 }}>👥 Campaign Applicants & Influencers</h2>
                            <button
                                onClick={() => setSelectedCampaign(null)}
                                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}
                            >
                                ✕
                            </button>
                        </div>

                        {loadingApplicants ? (
                            <div style={{ textAlign: 'center', padding: '2rem' }}>Loading applicants...</div>
                        ) : applicants.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {applicants.map(applicant => (
                                    <div key={applicant.id} style={{
                                        padding: '1rem 1.5rem',
                                        background: 'rgba(255,255,255,0.03)',
                                        borderRadius: '12px',
                                        border: '1px solid rgba(255,255,255,0.08)',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                        gap: '1rem'
                                    }}>
                                        <div>
                                            <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>
                                                {applicant.influencer_name}
                                            </div>
                                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                                {applicant.influencer_email}
                                            </div>
                                            {applicant.application_message && (
                                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.5rem', fontStyle: 'italic' }}>
                                                    "{applicant.application_message}"
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <span style={{ color: applicant.agreed_price ? '#10B981' : '#F59E0B', fontWeight: '600' }}>
                                                {applicant.agreed_price && applicant.agreed_price > 0
                                                    ? `₹${applicant.agreed_price.toLocaleString()}`
                                                    : '💬 Negotiable'}
                                            </span>
                                            <span style={{
                                                padding: '0.25rem 0.75rem',
                                                borderRadius: '20px',
                                                fontSize: '0.75rem',
                                                fontWeight: '600',
                                                background: applicant.status === 'active' || applicant.status === 'completed'
                                                    ? 'rgba(16, 185, 129, 0.2)'
                                                    : applicant.status === 'accepted'
                                                        ? 'rgba(59, 130, 246, 0.2)'
                                                        : applicant.status === 'invited' || applicant.status === 'applied'
                                                            ? 'rgba(251, 191, 36, 0.2)'
                                                            : 'rgba(107, 114, 128, 0.2)',
                                                color: applicant.status === 'active' || applicant.status === 'completed'
                                                    ? '#10B981'
                                                    : applicant.status === 'accepted'
                                                        ? '#3B82F6'
                                                        : applicant.status === 'invited' || applicant.status === 'applied'
                                                            ? '#F59E0B'
                                                            : '#6B7280'
                                            }}>
                                                {applicant.status.toUpperCase()}
                                            </span>

                                            {applicant.payment_status === 'paid' && (
                                                <span style={{
                                                    padding: '0.25rem 0.75rem',
                                                    borderRadius: '20px',
                                                    fontSize: '0.75rem',
                                                    fontWeight: '600',
                                                    background: 'rgba(16, 185, 129, 0.1)',
                                                    color: '#10B981',
                                                    border: '1px solid rgba(16, 185, 129, 0.3)'
                                                }}>
                                                    🔒 IN ESCROW
                                                </span>
                                            )}
                                            <button
                                                className="btn btn-outline btn-sm"
                                                style={{ fontSize: '0.85rem', padding: '0.4rem 0.8rem' }}
                                                onClick={() => navigate(`/influencer/${applicant.influencer_id}`)}
                                            >
                                                View Profile
                                            </button>

                                            {applicant.status === 'accepted' && (
                                                <button
                                                    className="btn btn-primary btn-sm"
                                                    style={{
                                                        fontSize: '0.85rem',
                                                        padding: '0.4rem 0.8rem',
                                                        background: '#10B981',
                                                        borderColor: '#10B981'
                                                    }}
                                                    onClick={() => handlePay(selectedCampaign!, applicant.influencer_id, applicant.agreed_price)}
                                                >
                                                    💰 Pay to Escrow
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📭</div>
                                <p>No applicants yet for this campaign.</p>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => {
                                        setSelectedCampaign(null);
                                        navigate('/influencer-search');
                                    }}
                                >
                                    🔍 Find & Invite Influencers
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default BrowseCampaigns;

