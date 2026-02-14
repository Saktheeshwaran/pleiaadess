import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import './CampaignInvitations.css';

interface Invitation {
    id: number;
    campaign_id: number;
    campaign_title: string;
    campaign_description?: string;
    campaign_budget?: number;
    campaign_category?: string;
    status: string;
    agreed_price: number;
    created_at: string;
    content_upload_start?: string;
    content_upload_end?: string;
    payment_status?: string;
}

const CampaignInvitations = () => {
    const navigate = useNavigate();
    const [invitations, setInvitations] = useState<Invitation[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAcceptModal, setShowAcceptModal] = useState(false);
    const [selectedInvitation, setSelectedInvitation] = useState<Invitation | null>(null);
    const [uploadDates, setUploadDates] = useState({
        startDate: '',
        endDate: ''
    });

    useEffect(() => {
        loadInvitations();
    }, []);

    const loadInvitations = async () => {
        try {
            setLoading(true);
            // api.get now returns AxiosResponse, so we access .data
            const response = await api.get('/my-campaigns');
            setInvitations(response.data || []);
        } catch (error) {
            console.error('Failed to load invitations:', error);
            toast.error('Failed to load campaign invitations');
        } finally {
            setLoading(false);
        }
    };

    const openAcceptModal = (invitation: Invitation) => {
        setSelectedInvitation(invitation);
        // Set default dates to next week
        const startDate = new Date();
        startDate.setDate(startDate.getDate() + 1);
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 7);

        setUploadDates({
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0]
        });
        setShowAcceptModal(true);
    };

    const acceptInvitation = async () => {
        if (!selectedInvitation) return;

        if (!uploadDates.startDate || !uploadDates.endDate) {
            toast.error('Please select start and end dates for content upload');
            return;
        }

        if (new Date(uploadDates.endDate) < new Date(uploadDates.startDate)) {
            toast.error('End date must be after start date');
            return;
        }

        try {
            await api.put(`/campaigns/${selectedInvitation.campaign_id}/accept`, {
                content_upload_start: uploadDates.startDate,
                content_upload_end: uploadDates.endDate
            });
            toast.success('Campaign accepted! The brand will be notified to make payment.');
            setShowAcceptModal(false);
            setSelectedInvitation(null);
            loadInvitations();
        } catch (error: any) {
            console.error('Failed to accept:', error);
            toast.error(error.response?.data?.detail || 'Failed to accept invitation');
        }
    };

    const rejectInvitation = async (invitation: Invitation) => {
        if (!confirm('Are you sure you want to reject this invitation?')) return;

        try {
            await api.put(`/campaigns/${invitation.campaign_id}/reject`);
            toast.success('Invitation rejected');
            loadInvitations();
        } catch (error: any) {
            console.error('Failed to reject:', error);
            toast.error(error.response?.data?.detail || 'Failed to reject invitation');
        }
    };

    const getStatusBadge = (status: string, paymentStatus?: string) => {
        if (status === 'invited') {
            return <span className="status-badge invited">📩 Pending Response</span>;
        } else if (status === 'accepted' && paymentStatus === 'pending') {
            return <span className="status-badge awaiting-payment">⏳ Awaiting Payment</span>;
        } else if (status === 'accepted' && paymentStatus === 'paid') {
            return <span className="status-badge active">✅ Active - Start Working!</span>;
        } else if (status === 'active') {
            return <span className="status-badge active">🎬 In Progress</span>;
        } else if (status === 'completed') {
            return <span className="status-badge completed">✅ Completed</span>;
        } else if (status === 'rejected') {
            return <span className="status-badge rejected">❌ Rejected</span>;
        }
        return <span className="status-badge">{status}</span>;
    };

    const formatPrice = (price: number) => {
        return '₹' + price?.toLocaleString('en-IN');
    };

    return (
        <div className="invitations-container">
            <div className="invitations-header">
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
                <h1>📬 Campaign Invitations</h1>
                <p className="subtitle">Manage your campaign invitations and collaborations</p>
            </div>

            {loading ? (
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Loading invitations...</p>
                </div>
            ) : invitations.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📭</div>
                    <h2>No Invitations Yet</h2>
                    <p>When brands invite you to campaigns, they'll appear here!</p>
                    <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
                        Go to Dashboard
                    </button>
                </div>
            ) : (
                <div className="invitations-grid">
                    {invitations.map((invitation) => (
                        <div key={invitation.id} className={`invitation-card status-${invitation.status}`}>
                            <div className="invitation-header">
                                <h3 onClick={() => navigate(`/campaign/${invitation.campaign_id}`)} style={{ cursor: 'pointer', color: 'var(--primary-color)' }}>
                                    {invitation.campaign_title}
                                </h3>
                                {getStatusBadge(invitation.status, invitation.payment_status)}
                            </div>

                            <div className="invitation-details">
                                {/* Campaign Budget */}
                                <div className="detail-row budget-row">
                                    <span className="label">💵 Campaign Budget:</span>
                                    <span className="value budget-value">
                                        {invitation.campaign_budget && invitation.campaign_budget > 0
                                            ? formatPrice(invitation.campaign_budget)
                                            : 'Not specified'}
                                    </span>
                                </div>

                                {/* Offered Rate */}
                                <div className="detail-row">
                                    <span className="label">💰 Your Rate:</span>
                                    <span className="value" style={{
                                        color: invitation.agreed_price && invitation.agreed_price > 0
                                            ? '#10B981'
                                            : '#F59E0B',
                                        fontWeight: '600'
                                    }}>
                                        {invitation.agreed_price && invitation.agreed_price > 0
                                            ? formatPrice(invitation.agreed_price)
                                            : '💬 Negotiable'}
                                    </span>
                                </div>

                                <div className="detail-row">
                                    <span className="label">🏷️ Category:</span>
                                    <span className="value">{invitation.campaign_category || 'General'}</span>
                                </div>

                                {invitation.campaign_description && (
                                    <div className="detail-description">
                                        <span className="label">📝 Description:</span>
                                        <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                            {invitation.campaign_description.length > 120
                                                ? invitation.campaign_description.substring(0, 120) + '...'
                                                : invitation.campaign_description}
                                        </p>
                                    </div>
                                )}

                                <div className="detail-row">
                                    <span className="label">📅 Invited:</span>
                                    <span className="value">{new Date(invitation.created_at).toLocaleDateString()}</span>
                                </div>

                                {invitation.content_upload_start && (
                                    <div className="detail-row">
                                        <span className="label">🎬 Content Period:</span>
                                        <span className="value">
                                            {new Date(invitation.content_upload_start).toLocaleDateString()} -
                                            {new Date(invitation.content_upload_end || '').toLocaleDateString()}
                                        </span>
                                    </div>
                                )}

                                {/* View Details Button */}
                                <button
                                    className="btn btn-outline btn-sm view-details-btn"
                                    onClick={() => navigate(`/campaign/${invitation.campaign_id}`)}
                                    style={{ marginTop: '1rem', width: '100%' }}
                                >
                                    👁️ View Full Campaign Details
                                </button>
                            </div>

                            {invitation.status === 'invited' && (
                                <div className="invitation-actions">
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => openAcceptModal(invitation)}
                                    >
                                        ✅ Accept & Set Dates
                                    </button>
                                    <button
                                        className="btn btn-outline btn-danger"
                                        onClick={() => rejectInvitation(invitation)}
                                    >
                                        ❌ Decline
                                    </button>
                                </div>
                            )}

                            {invitation.status === 'accepted' && invitation.payment_status === 'pending' && (
                                <div className="payment-pending-notice">
                                    <span className="notice-icon">⏳</span>
                                    <div className="notice-text">
                                        <strong>Waiting for Brand Payment</strong>
                                        <p>The brand needs to pay before you can start working.</p>
                                    </div>
                                </div>
                            )}

                            {invitation.status === 'accepted' && invitation.payment_status === 'paid' && (
                                <div className="ready-to-work-notice">
                                    <span className="notice-icon">🚀</span>
                                    <div className="notice-text">
                                        <strong>Payment Received - Start Working!</strong>
                                        <p>Create your content and upload proof when done.</p>
                                    </div>
                                    <button className="btn btn-primary btn-sm">
                                        📤 Upload Proof
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Accept Modal with Date Picker */}
            {showAcceptModal && selectedInvitation && (
                <div className="modal-overlay" onClick={() => setShowAcceptModal(false)}>
                    <div className="modal-content accept-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>✅ Accept Campaign Invitation</h2>
                            <button className="modal-close" onClick={() => setShowAcceptModal(false)}>×</button>
                        </div>

                        <div className="modal-body">
                            <div className="campaign-summary">
                                <h3>{selectedInvitation.campaign_title}</h3>
                                <p className="rate">💰 Rate: {formatPrice(selectedInvitation.agreed_price || 0)}</p>
                            </div>

                            <div className="date-selection">
                                <h4>📅 When will you upload the content?</h4>
                                <p className="date-hint">Set the date range when you'll create and upload your content.</p>

                                <div className="date-inputs">
                                    <div className="date-field">
                                        <label>Start Date</label>
                                        <input
                                            type="date"
                                            value={uploadDates.startDate}
                                            onChange={(e) => setUploadDates({ ...uploadDates, startDate: e.target.value })}
                                            min={new Date().toISOString().split('T')[0]}
                                        />
                                    </div>
                                    <div className="date-field">
                                        <label>End Date</label>
                                        <input
                                            type="date"
                                            value={uploadDates.endDate}
                                            onChange={(e) => setUploadDates({ ...uploadDates, endDate: e.target.value })}
                                            min={uploadDates.startDate || new Date().toISOString().split('T')[0]}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="escrow-notice">
                                <span className="escrow-icon">🔒</span>
                                <div className="escrow-text">
                                    <strong>Secure Payment</strong>
                                    <p>Once you accept, the brand will be prompted to pay. The payment will be held securely and released to you after completing the work.</p>
                                </div>
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button
                                className="btn btn-outline"
                                onClick={() => setShowAcceptModal(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn btn-primary"
                                onClick={acceptInvitation}
                            >
                                ✅ Accept & Confirm Dates
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CampaignInvitations;
