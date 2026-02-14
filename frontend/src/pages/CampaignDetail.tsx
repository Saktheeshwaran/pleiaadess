import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import './CampaignDetail.css';

interface CampaignDetailData {
    id: number;
    title: string;
    description: string;
    category: string;
    budget: number;
    status: string;
    start_date: string;
    end_date: string;
    required_deliverables: any;
    target_platforms: any;
    target_audience: any;
    influencer_assignment?: {
        status: string;
        agreed_price: number;
        accepted_at?: string;
        application_message?: string;
        content_upload_start?: string;
        content_upload_end?: string;
        payment_status?: string;
        payment_at?: string;
        submitted_at?: string;
        completed_at?: string;
        created_at: string;
    };
    participants?: Array<{
        id: number;
        influencer_id: number;
        influencer_name: string;
        influencer_email: string;
        status: string;
        agreed_price: number;
        accepted_at?: string;
        payment_status?: string;
        payment_at?: string;
        submitted_at?: string;
        completed_at?: string;
        created_at: string;
    }>;
    proofs?: Array<{
        id: number;
        influencer_id: number;
        influencer_name?: string;
        platform: string;
        post_url: string;
        caption?: string;
        views?: number;
        likes?: number;
        comments?: number;
        shares?: number;
        posted_at: string;
        submitted_at: string;
        status: string;
    }>;
}

const ProcessTimeline = ({ assignment }: { assignment: any }) => {
    if (!assignment) return null;

    const events = [
        { label: 'Application Sent', date: assignment.created_at, icon: '📝', completed: true },
        { label: 'Accepted by Brand', date: assignment.accepted_at, icon: '🤝', completed: !!assignment.accepted_at },
        { label: 'Payment Made', date: assignment.payment_at, icon: '💰', completed: !!assignment.payment_at },
        { label: 'Work Submitted', date: assignment.submitted_at, icon: '📤', completed: assignment.status === 'submitted' || assignment.status === 'completed' },
        { label: 'Campaign Completed', date: assignment.completed_at, icon: '✅', completed: !!assignment.completed_at }
    ];

    return (
        <div className="process-timeline">
            <h3>📈 Campaign Progress</h3>
            <div className="timeline-items">
                {events.map((event, index) => (
                    <div key={index} className={`timeline-item ${event.completed ? 'completed' : 'pending'}`}>
                        <div className="timeline-icon">{event.icon}</div>
                        <div className="timeline-content">
                            <div className="timeline-label">{event.label}</div>
                            {event.date && (
                                <div className="timeline-date">
                                    {new Date(event.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                                </div>
                            )}
                        </div>
                        {index < events.length - 1 && <div className="timeline-connector"></div>}
                    </div>
                ))}
            </div>
        </div>
    );
};

const CampaignDetail = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [campaign, setCampaign] = useState<CampaignDetailData | null>(null);
    const [loading, setLoading] = useState(true);
    const [publishing, setPublishing] = useState(false);
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [uploadDates, setUploadDates] = useState({
        startDate: '',
        endDate: ''
    });

    useEffect(() => {
        loadCampaignDetails();
    }, [id]);

    const loadCampaignDetails = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/campaigns/${id}`);
            setCampaign(response);
        } catch (error) {
            console.error('Failed to load campaign details:', error);
            toast.error('Could not load campaign details');
            navigate(-1);
        } finally {
            setLoading(false);
        }
    };

    const handlePublish = async () => {
        if (!id) return;
        try {
            setPublishing(true);
            await api.post(`/campaigns/${id}/publish`);
            toast.success('Campaign published successfully!');
            loadCampaignDetails();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || 'Failed to publish campaign');
        } finally {
            setPublishing(false);
        }
    };

    const openAcceptModal = () => {
        const start = new Date();
        start.setDate(start.getDate() + 1);
        const end = new Date();
        end.setDate(end.getDate() + 7);

        setUploadDates({
            startDate: start.toISOString().split('T')[0],
            endDate: end.toISOString().split('T')[0]
        });
        setShowAcceptModal(true);
    };

    const handleAccept = async () => {
        if (!id) return;

        // Validation
        if (!uploadDates.startDate || !uploadDates.endDate) {
            toast.error('Please select both start and end dates');
            return;
        }

        if (new Date(uploadDates.endDate) < new Date(uploadDates.startDate)) {
            toast.error('End date cannot be earlier than start date');
            return;
        }

        try {
            toast.loading('Accepting invitation...', { id: 'accept-invitation' });
            await api.put(`/campaigns/${id}/accept`, {
                content_upload_start: uploadDates.startDate,
                content_upload_end: uploadDates.endDate
            });
            toast.success('Campaign accepted!', { id: 'accept-invitation' });
            setShowAcceptModal(false);
            loadCampaignDetails();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || 'Failed to accept invitation', { id: 'accept-invitation' });
        }
    };

    const handleReject = async () => {
        if (!id || !confirm('Are you sure you want to decline this invitation?')) return;
        try {
            await api.put(`/campaigns/${id}/reject`);
            toast.success('Invitation declined');
            loadCampaignDetails();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || 'Failed to decline invitation');
        }
    };

    const handleApproveProof = async (proofId: number) => {
        if (!confirm('Approve this proof submission?')) return;
        try {
            await api.put(`/campaigns/${id}/proof/${proofId}/approve`);
            toast.success('Proof approved! Payment will be processed.');
            loadCampaignDetails();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || 'Failed to approve proof');
        }
    };

    const handleRejectProof = async (proofId: number) => {
        const reason = prompt('Reason for rejection (optional):');
        if (reason === null) return; // User cancelled
        try {
            await api.put(`/campaigns/${id}/proof/${proofId}/reject`, { reason });
            toast.success('Proof rejected. Influencer will be notified.');
            loadCampaignDetails();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || 'Failed to reject proof');
        }
    };

    const formatPrice = (price: number) => {
        return '₹' + price?.toLocaleString('en-IN');
    };

    const getStatusText = (status: string) => {
        const statuses: Record<string, string> = {
            'invited': '📩 Invitation Received',
            'applied': '📝 Application Sent',
            'accepted': '🤝 Accepted - Waiting for Payment',
            'active': '🎬 Active - In Progress',
            'submitted': '📤 Work Submitted',
            'completed': '✅ Completed',
            'rejected': '❌ Rejected'
        };
        return statuses[status] || status;
    };

    if (loading) {
        return (
            <div className="campaign-detail-container">
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading campaign details...</p>
                </div>
            </div>
        );
    }

    if (!campaign) return null;

    return (
        <div className="campaign-detail-container">
            <div className="campaign-detail-content">
                {/* Header with Logo */}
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
                    <button className="back-button" onClick={() => navigate(-1)}>
                        ← Back
                    </button>
                </header>

                <header className="campaign-header">
                    <div className="title-section">
                        <span className="category-badge">{campaign.category || 'General'}</span>
                        <h1>{campaign.title}</h1>
                        <div className="campaign-status-main">
                            Status: <span className={`status-${campaign.status}`}>{campaign.status.toUpperCase()}</span>
                        </div>
                    </div>

                    <div className="action-section">
                        <div className="budget-display">
                            <span className="budget-label">Campaign Budget</span>
                            <span className="budget-value">{formatPrice(campaign.budget)}</span>
                        </div>

                        {/* Publish Button for Advertisers */}
                        {campaign.status === 'draft' && user?.role === 'advertiser' && (
                            <button
                                className="btn btn-primary"
                                onClick={handlePublish}
                                disabled={publishing}
                                style={{ marginTop: '1rem', width: '100%' }}
                            >
                                {publishing ? 'Publishing...' : '🚀 Publish Campaign'}
                            </button>
                        )}

                        {/* Invitation Actions Section */}
                        {campaign.influencer_assignment?.status === 'invited' && (
                            <div className="invitation-responses" style={{ display: 'flex', gap: '1rem', marginTop: '1rem', width: '100%', maxWidth: '300px' }}>
                                <button className="btn btn-primary" onClick={() => openAcceptModal()} style={{ flex: 1, padding: '0.85rem' }}>
                                    ✅ Accept
                                </button>
                                <button className="btn btn-outline" onClick={handleReject} style={{ flex: 1, padding: '0.85rem', borderColor: '#ef4444', color: '#ef4444' }}>
                                    ❌ Decline
                                </button>
                            </div>
                        )}
                    </div>
                </header>

                {/* New Invitation Alert Banner */}
                {campaign.influencer_assignment?.status === 'invited' && (
                    <div className="invitation-banner" style={{
                        background: 'rgba(59, 130, 246, 0.1)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        padding: '1.25rem',
                        borderRadius: '16px',
                        marginBottom: '2rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem'
                    }}>
                        <span style={{ fontSize: '1.5rem' }}>📬</span>
                        <div>
                            <strong style={{ display: 'block', color: '#3B82F6' }}>You've been invited!</strong>
                            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                The brand would like you to participate in this campaign. Review the details below and respond to start working.
                            </p>
                        </div>
                    </div>
                )}

                <div className="detail-grid">
                    <div className="main-content">
                        <div className="detail-card">
                            <h2>📝 Description</h2>
                            <p>{campaign.description}</p>

                            {/* Assign to Influencer Button */}
                            {(user?.role === 'advertiser' || user?.role === 'admin') && campaign.status === 'active' && (
                                <button
                                    className="btn btn-primary"
                                    onClick={() => navigate('/influencer-search')}
                                    style={{
                                        marginTop: '1.5rem',
                                        width: '100%',
                                        padding: '0.85rem 1.5rem',
                                        fontSize: '1rem',
                                        fontWeight: '600'
                                    }}
                                >
                                    🎯 Assign to Influencer
                                </button>
                            )}
                        </div>

                        {/* Timeline for Influencers */}
                        {campaign.influencer_assignment && (
                            <div className="detail-card">
                                <ProcessTimeline assignment={campaign.influencer_assignment} />
                            </div>
                        )}

                        {/* Participants List for Advertisers/Admins */}
                        {(user?.role === 'advertiser' || user?.role === 'admin') && campaign.participants && campaign.participants.length > 0 && (
                            <div className="detail-card">
                                <h2>👥 Selected Influencers ({campaign.participants.length})</h2>
                                <div className="participants-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    {campaign.participants.map(p => (
                                        <div key={p.id} className="participant-item" style={{
                                            padding: '1.25rem',
                                            background: 'rgba(255, 255, 255, 0.03)',
                                            borderRadius: '16px',
                                            border: '1px solid rgba(255, 255, 255, 0.08)'
                                        }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                                <div>
                                                    <strong style={{ display: 'block', fontSize: '1.1rem' }}>{p.influencer_name}</strong>
                                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{p.influencer_email}</span>
                                                </div>
                                                <span className={`status-${p.status}`} style={{
                                                    padding: '4px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '600'
                                                }}>
                                                    {p.status.toUpperCase()}
                                                </span>
                                            </div>
                                            <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '12px' }}>
                                                <ProcessTimeline assignment={p} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Proof Submissions for Advertisers/Admins */}
                        {(user?.role === 'advertiser' || user?.role === 'admin') && campaign.proofs && campaign.proofs.length > 0 && (
                            <div className="detail-card">
                                <h2>📤 Submitted Proofs ({campaign.proofs.length})</h2>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
                                    {campaign.proofs.map(proof => (
                                        <div key={proof.id} style={{
                                            padding: '1.5rem',
                                            background: proof.status === 'approved' ? 'rgba(39, 174, 96, 0.1)' :
                                                proof.status === 'rejected' ? 'rgba(231, 76, 60, 0.1)' :
                                                    'rgba(255, 255, 255, 0.03)',
                                            borderRadius: '16px',
                                            border: `1px solid ${proof.status === 'approved' ? 'rgba(39, 174, 96, 0.3)' :
                                                proof.status === 'rejected' ? 'rgba(231, 76, 60, 0.3)' :
                                                    'rgba(255, 255, 255, 0.08)'
                                                }`
                                        }}>
                                            {/* Proof Header */}
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                                                <div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                                        <span style={{ fontSize: '1.5rem' }}>
                                                            {proof.platform === 'instagram' ? '📸' :
                                                                proof.platform === 'youtube' ? '📺' :
                                                                    proof.platform === 'tiktok' ? '🎵' : '📱'}
                                                        </span>
                                                        <strong style={{ fontSize: '1.1rem' }}>
                                                            {proof.platform.charAt(0).toUpperCase() + proof.platform.slice(1)} Post
                                                        </strong>
                                                    </div>
                                                    {proof.influencer_name && (
                                                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                                            By: {proof.influencer_name}
                                                        </div>
                                                    )}
                                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                                        Submitted: {new Date(proof.submitted_at).toLocaleString()}
                                                    </div>
                                                </div>
                                                <span style={{
                                                    padding: '4px 12px',
                                                    borderRadius: '20px',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '600',
                                                    background: proof.status === 'approved' ? '#27ae60' :
                                                        proof.status === 'rejected' ? '#e74c3c' :
                                                            '#f39c12',
                                                    color: 'white'
                                                }}>
                                                    {proof.status.toUpperCase()}
                                                </span>
                                            </div>

                                            {/* Post URL */}
                                            <div style={{ marginBottom: '1rem' }}>
                                                <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>🔗 Post URL:</strong>
                                                <a
                                                    href={proof.post_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{
                                                        color: 'var(--primary-color)',
                                                        wordBreak: 'break-all',
                                                        textDecoration: 'none',
                                                        padding: '0.5rem',
                                                        background: 'rgba(59, 130, 246, 0.1)',
                                                        borderRadius: '8px',
                                                        display: 'inline-block'
                                                    }}
                                                >
                                                    {proof.post_url}
                                                </a>
                                            </div>

                                            {/* Caption */}
                                            {proof.caption && (
                                                <div style={{ marginBottom: '1rem' }}>
                                                    <strong style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>📝 Caption:</strong>
                                                    <div style={{
                                                        padding: '0.75rem',
                                                        background: 'var(--bg-primary)',
                                                        borderRadius: '8px',
                                                        fontSize: '0.9rem',
                                                        lineHeight: '1.5'
                                                    }}>
                                                        {proof.caption}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Engagement Metrics */}
                                            {(proof.views || proof.likes || proof.comments || proof.shares) && (
                                                <div style={{ marginBottom: '1rem' }}>
                                                    <strong style={{ display: 'block', marginBottom: '0.75rem', fontSize: '0.9rem' }}>📊 Engagement Metrics:</strong>
                                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '0.75rem' }}>
                                                        {(proof.views || 0) > 0 && (
                                                            <div style={{ textAlign: 'center', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                                                <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#3498db' }}>
                                                                    {(proof.views || 0).toLocaleString()}
                                                                </div>
                                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                                                    👁️ Views
                                                                </div>
                                                            </div>
                                                        )}
                                                        {(proof.likes || 0) > 0 && (
                                                            <div style={{ textAlign: 'center', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                                                <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#e74c3c' }}>
                                                                    {(proof.likes || 0).toLocaleString()}
                                                                </div>
                                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                                                    ❤️ Likes
                                                                </div>
                                                            </div>
                                                        )}
                                                        {(proof.comments || 0) > 0 && (
                                                            <div style={{ textAlign: 'center', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                                                <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#27ae60' }}>
                                                                    {(proof.comments || 0).toLocaleString()}
                                                                </div>
                                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                                                    💬 Comments
                                                                </div>
                                                            </div>
                                                        )}
                                                        {(proof.shares || 0) > 0 && (
                                                            <div style={{ textAlign: 'center', padding: '0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                                                                <div style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f39c12' }}>
                                                                    {(proof.shares || 0).toLocaleString()}
                                                                </div>
                                                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                                                                    🔄 Shares
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Action Buttons */}
                                            {proof.status === 'pending' && (
                                                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                                    <button
                                                        className="btn btn-primary"
                                                        onClick={() => handleApproveProof(proof.id)}
                                                        style={{ flex: 1 }}
                                                    >
                                                        ✅ Approve & Release Payment
                                                    </button>
                                                    <button
                                                        className="btn btn-outline"
                                                        onClick={() => handleRejectProof(proof.id)}
                                                        style={{ flex: 1, borderColor: '#e74c3c', color: '#e74c3c' }}
                                                    >
                                                        ❌ Reject
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {campaign.required_deliverables && (() => {
                            // Parse deliverables - could be a JSON object or array
                            const deliverables = campaign.required_deliverables;
                            const items: { label: string; value: string | string[] }[] = [];

                            if (typeof deliverables === 'object' && !Array.isArray(deliverables)) {
                                // Handle structured object format
                                if (deliverables.deliverables && Array.isArray(deliverables.deliverables) && deliverables.deliverables.length > 0) {
                                    items.push({ label: '📋 Deliverables', value: deliverables.deliverables });
                                }
                                if (deliverables.requirements && Array.isArray(deliverables.requirements) && deliverables.requirements.length > 0) {
                                    items.push({ label: '📝 Requirements', value: deliverables.requirements });
                                }
                                if (deliverables.callToAction) {
                                    items.push({ label: '🎯 Call to Action', value: deliverables.callToAction });
                                }
                                if (deliverables.hashtagsToUse && Array.isArray(deliverables.hashtagsToUse) && deliverables.hashtagsToUse.length > 0) {
                                    items.push({ label: '#️⃣ Hashtags', value: deliverables.hashtagsToUse });
                                }
                                if (deliverables.mentionsRequired && Array.isArray(deliverables.mentionsRequired) && deliverables.mentionsRequired.length > 0) {
                                    items.push({ label: '@️ Mentions', value: deliverables.mentionsRequired });
                                }
                            } else if (Array.isArray(deliverables)) {
                                // Handle array format
                                items.push({ label: '📋 Deliverables', value: deliverables.filter(d => d) });
                            } else if (typeof deliverables === 'string' && deliverables.trim()) {
                                items.push({ label: '📋 Deliverables', value: [deliverables] });
                            }

                            // Only render if we have items
                            if (items.length === 0) return null;

                            return (
                                <div className="detail-card">
                                    <h2>📦 Deliverables & Requirements</h2>
                                    <div className="deliverables-content">
                                        {items.map((item, index) => (
                                            <div key={index} className="deliverable-section">
                                                <h4>{item.label}</h4>
                                                {Array.isArray(item.value) ? (
                                                    <ul className="requirements-list">
                                                        {item.value.map((v, i) => (
                                                            <li key={i}>
                                                                <span className="check-icon">✓</span>
                                                                <span>{v}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <p className="deliverable-text">{item.value}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}
                    </div>

                    <div className="sidebar">
                        <div className="detail-card">
                            <h2>ℹ️ Quick Info</h2>
                            <div className="info-row">
                                <span className="info-label">Start Date</span>
                                <span className="info-value">{new Date(campaign.start_date).toLocaleDateString()}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">End Date</span>
                                <span className="info-value">{new Date(campaign.end_date).toLocaleDateString()}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Platforms</span>
                                <span className="info-value">
                                    {Array.isArray(campaign.target_platforms)
                                        ? campaign.target_platforms.join(', ')
                                        : campaign.target_platforms || 'Any'}
                                </span>
                            </div>
                        </div>

                        {campaign.influencer_assignment && (
                            <div className="participation-status">
                                <h2>🤝 Your Participation</h2>
                                <div className="status-item">
                                    <span className="label">Your Status</span>
                                    <span className="value">{getStatusText(campaign.influencer_assignment.status)}</span>
                                </div>
                                <div className="status-grid">
                                    <div className="status-item">
                                        <span className="label">Agreed Rate</span>
                                        <span className="value" style={{ color: '#10B981' }}>
                                            {formatPrice(campaign.influencer_assignment.agreed_price || campaign.budget)}
                                        </span>
                                    </div>
                                    {campaign.influencer_assignment.payment_status && (
                                        <div className="status-item">
                                            <span className="label">Payment</span>
                                            <span className="value">{campaign.influencer_assignment.payment_status.toUpperCase()}</span>
                                        </div>
                                    )}
                                </div>

                                {campaign.influencer_assignment.content_upload_start && (
                                    <div className="status-item mt-3" style={{ marginTop: '1rem' }}>
                                        <span className="label">Upload Window</span>
                                        <span className="value">
                                            {new Date(campaign.influencer_assignment.content_upload_start).toLocaleDateString()} -
                                            {new Date(campaign.influencer_assignment.content_upload_end || '').toLocaleDateString()}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Accept Modal */}
            {showAcceptModal && campaign && (
                <div className="modal-overlay" onClick={() => setShowAcceptModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{
                        background: 'var(--surface)',
                        padding: '2rem',
                        borderRadius: '16px',
                        maxWidth: '500px',
                        width: '100%',
                        border: '1px solid var(--border-color)'
                    }}>
                        <h2>📅 Schedule Your Content</h2>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                            Choose the time window when you will create and upload your content for <strong>{campaign.title}</strong>.
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Upload Start Date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={uploadDates.startDate}
                                    onChange={e => setUploadDates({ ...uploadDates, startDate: e.target.value })}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-primary)' }}
                                />
                            </div>
                            <div className="form-group">
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Upload End Date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={uploadDates.endDate}
                                    onChange={e => setUploadDates({ ...uploadDates, endDate: e.target.value })}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--background)', color: 'var(--text-primary)' }}
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button className="btn btn-outline" onClick={() => setShowAcceptModal(false)} style={{ flex: 1 }}>
                                Cancel
                            </button>
                            <button className="btn btn-primary" onClick={handleAccept} style={{ flex: 1 }}>
                                Confirm & Accept
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CampaignDetail;
