import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useAuthStore } from '../store/authStore';
import { UserRole } from '../types';
import {
    adminService,
    PlatformStats,
    AdminKYCDocument,
    AdminUser,
    ContentModeration,
    Dispute,
} from '../services/adminService';
import './AdminDashboard.css';

type AdminTab = 'overview' | 'kyc' | 'users' | 'moderation' | 'disputes' | 'settings';

const AdminDashboard: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();

    const [activeTab, setActiveTab] = useState<AdminTab>('overview');
    const [stats, setStats] = useState<PlatformStats | null>(null);
    const [kycDocuments, setKycDocuments] = useState<AdminKYCDocument[]>([]);
    const [users, setUsers] = useState<AdminUser[]>([]);
    const [moderationQueue, setModerationQueue] = useState<ContentModeration[]>([]);
    const [disputes, setDisputes] = useState<Dispute[]>([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [kycFilter, setKycFilter] = useState<string>('pending');
    const [userRoleFilter, setUserRoleFilter] = useState<string>('');
    const [disputeStatusFilter, setDisputeStatusFilter] = useState<string>('open');

    useEffect(() => {
        // Check if user is admin
        if (user?.role !== UserRole.ADMIN) {
            toast.error('Access denied. Admin privileges required.');
            navigate('/dashboard');
            return;
        }
        loadData();
    }, [user, navigate]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [statsData, kycData, usersData, moderationData, disputesData] = await Promise.all([
                adminService.getStats(),
                adminService.getKYCDocuments(kycFilter),
                adminService.getUsers(),
                adminService.getModerationQueue(),
                adminService.getDisputes(),
            ]);
            setStats(statsData);
            setKycDocuments(kycData);
            setUsers(usersData);
            setModerationQueue(moderationData);
            setDisputes(disputesData);
        } catch (error) {
            console.error('Failed to load admin data:', error);
            toast.error('Failed to load admin data');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    // KYC Actions
    const handleVerifyKYC = async (docId: number) => {
        try {
            await adminService.verifyDocument(docId);
            toast.success('Document verified successfully!');
            setKycDocuments(prev => prev.filter(d => d.id !== docId));
        } catch {
            toast.error('Failed to verify document');
        }
    };

    const handleRejectKYC = async (docId: number) => {
        const reason = prompt('Enter rejection reason:');
        if (!reason) return;
        try {
            await adminService.rejectDocument(docId, reason);
            toast.success('Document rejected');
            setKycDocuments(prev => prev.filter(d => d.id !== docId));
        } catch {
            toast.error('Failed to reject document');
        }
    };

    // User Actions
    const handleToggleUserStatus = async (userId: number, isActive: boolean) => {
        try {
            if (isActive) {
                await adminService.deactivateUser(userId);
                toast.success('User deactivated');
            } else {
                await adminService.activateUser(userId);
                toast.success('User activated');
            }
            setUsers(prev => prev.map(u =>
                u.id === userId ? { ...u, is_active: !isActive } : u
            ));
        } catch {
            toast.error('Failed to update user status');
        }
    };

    // Content Moderation Actions
    const handleApproveContent = async (contentId: number) => {
        try {
            await adminService.approveContent(contentId);
            toast.success('Content approved');
            setModerationQueue(prev => prev.filter(c => c.id !== contentId));
        } catch {
            toast.error('Failed to approve content');
        }
    };

    const handleRejectContent = async (contentId: number) => {
        const reason = prompt('Enter rejection reason:');
        if (!reason) return;
        try {
            await adminService.rejectContent(contentId, reason);
            toast.success('Content rejected');
            setModerationQueue(prev => prev.filter(c => c.id !== contentId));
        } catch {
            toast.error('Failed to reject content');
        }
    };

    // Dispute Actions
    const handleUpdateDispute = async (disputeId: number, newStatus: string) => {
        const resolution = newStatus === 'resolved' ? prompt('Enter resolution notes:') : undefined;
        try {
            await adminService.updateDisputeStatus(disputeId, newStatus, resolution || undefined);
            toast.success('Dispute updated');
            setDisputes(prev => prev.map(d =>
                d.id === disputeId ? { ...d, status: newStatus as Dispute['status'] } : d
            ));
        } catch {
            toast.error('Failed to update dispute');
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getStatusBadge = (status: string) => {
        const colors: Record<string, string> = {
            pending: 'warning',
            under_review: 'info',
            verified: 'success',
            rejected: 'error',
            approved: 'success',
            open: 'warning',
            investigating: 'info',
            resolved: 'success',
            closed: 'secondary',
        };
        return colors[status] || 'secondary';
    };

    const getPriorityBadge = (priority: string) => {
        const colors: Record<string, string> = {
            low: 'secondary',
            medium: 'info',
            high: 'warning',
            critical: 'error',
        };
        return colors[priority] || 'secondary';
    };

    if (loading) {
        return (
            <div className="admin-page">
                <div className="admin-loading">
                    <div className="spinner"></div>
                    <p>Loading admin dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="admin-page">
            {/* Sidebar */}
            <aside className="admin-sidebar">
                <div className="admin-sidebar-header">
                    <div className="nav-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                        <img src="/logo.png" alt="Pleiadess" className="logo-img" style={{ height: '64px' }} />
                        <span className="gradient-text">Pleiadess</span>
                    </div>
                </div>

                <nav className="admin-nav">
                    <button
                        className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <span className="nav-icon">📊</span>
                        <span>Overview</span>
                    </button>
                    <button
                        className={`admin-nav-item ${activeTab === 'kyc' ? 'active' : ''}`}
                        onClick={() => setActiveTab('kyc')}
                    >
                        <span className="nav-icon">🔐</span>
                        <span>KYC Review</span>
                        {stats && stats.pending_kyc > 0 && (
                            <span className="nav-badge">{stats.pending_kyc}</span>
                        )}
                    </button>
                    <button
                        className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}
                        onClick={() => setActiveTab('users')}
                    >
                        <span className="nav-icon">👥</span>
                        <span>Users</span>
                    </button>
                    <button
                        className={`admin-nav-item ${activeTab === 'moderation' ? 'active' : ''}`}
                        onClick={() => setActiveTab('moderation')}
                    >
                        <span className="nav-icon">🛡️</span>
                        <span>Moderation</span>
                        {moderationQueue.length > 0 && (
                            <span className="nav-badge">{moderationQueue.length}</span>
                        )}
                    </button>
                    <button
                        className={`admin-nav-item ${activeTab === 'disputes' ? 'active' : ''}`}
                        onClick={() => setActiveTab('disputes')}
                    >
                        <span className="nav-icon">⚖️</span>
                        <span>Disputes</span>
                        {disputes.filter(d => d.status === 'open').length > 0 && (
                            <span className="nav-badge warning">{disputes.filter(d => d.status === 'open').length}</span>
                        )}
                    </button>
                    <button
                        className={`admin-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
                        onClick={() => setActiveTab('settings')}
                    >
                        <span className="nav-icon">⚙️</span>
                        <span>Settings</span>
                    </button>
                </nav>

                <div className="admin-sidebar-footer">
                    <div className="admin-user-info">
                        <div className="admin-avatar">👤</div>
                        <div className="admin-user-details">
                            <p className="admin-user-name">{user?.full_name}</p>
                            <p className="admin-user-role">Administrator</p>
                        </div>
                    </div>
                    <button className="admin-logout-btn" onClick={handleLogout}>
                        🚪 Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="admin-main">
                {/* Overview Tab */}
                {activeTab === 'overview' && (
                    <div className="admin-section">
                        <div className="admin-section-header">
                            <h2>📊 Platform Overview</h2>
                            <button className="btn btn-ghost" onClick={loadData}>
                                🔄 Refresh
                            </button>
                        </div>

                        <div className="admin-stats-grid">
                            <div className="admin-stat-card">
                                <div className="stat-icon purple">👥</div>
                                <div className="stat-content">
                                    <h3>{stats?.total_users || 0}</h3>
                                    <p>Total Users</p>
                                </div>
                            </div>
                            <div className="admin-stat-card">
                                <div className="stat-icon green">✅</div>
                                <div className="stat-content">
                                    <h3>{stats?.active_users || 0}</h3>
                                    <p>Active Users</p>
                                </div>
                            </div>
                            <div className="admin-stat-card">
                                <div className="stat-icon pink">🎨</div>
                                <div className="stat-content">
                                    <h3>{stats?.influencers || 0}</h3>
                                    <p>Influencers</p>
                                </div>
                            </div>
                            <div className="admin-stat-card">
                                <div className="stat-icon blue">💼</div>
                                <div className="stat-content">
                                    <h3>{stats?.advertisers || 0}</h3>
                                    <p>Brands</p>
                                </div>
                            </div>
                            <div className="admin-stat-card">
                                <div className="stat-icon orange">📋</div>
                                <div className="stat-content">
                                    <h3>{stats?.pending_kyc || 0}</h3>
                                    <p>Pending KYC</p>
                                </div>
                            </div>
                            <div className="admin-stat-card">
                                <div className="stat-icon cyan">📊</div>
                                <div className="stat-content">
                                    <h3>{stats?.total_campaigns || 0}</h3>
                                    <p>Total Campaigns</p>
                                </div>
                            </div>
                            <div className="admin-stat-card">
                                <div className="stat-icon yellow">⚡</div>
                                <div className="stat-content">
                                    <h3>{stats?.active_campaigns || 0}</h3>
                                    <p>Active Campaigns</p>
                                </div>
                            </div>
                            <div className="admin-stat-card highlight">
                                <div className="stat-icon gold">💰</div>
                                <div className="stat-content">
                                    <h3>{formatCurrency(stats?.platform_revenue || 0)}</h3>
                                    <p>Platform Revenue</p>
                                </div>
                            </div>
                        </div>

                        <div className="admin-quick-actions">
                            <h3>Quick Actions</h3>
                            <div className="quick-action-grid">
                                <button className="quick-action-btn" onClick={() => setActiveTab('kyc')}>
                                    <span>🔐</span>
                                    <span>Review KYC ({stats?.pending_kyc || 0})</span>
                                </button>
                                <button className="quick-action-btn" onClick={() => setActiveTab('moderation')}>
                                    <span>🛡️</span>
                                    <span>Content Queue ({moderationQueue.length})</span>
                                </button>
                                <button className="quick-action-btn" onClick={() => setActiveTab('disputes')}>
                                    <span>⚖️</span>
                                    <span>Open Disputes ({disputes.filter(d => d.status === 'open').length})</span>
                                </button>
                                <button className="quick-action-btn" onClick={() => setActiveTab('users')}>
                                    <span>👥</span>
                                    <span>Manage Users</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* KYC Review Tab */}
                {activeTab === 'kyc' && (
                    <div className="admin-section">
                        <div className="admin-section-header">
                            <h2>🔐 KYC Document Review</h2>
                            <div className="admin-filters">
                                <select
                                    value={kycFilter}
                                    onChange={(e) => setKycFilter(e.target.value)}
                                    className="admin-select"
                                >
                                    <option value="">All Status</option>
                                    <option value="pending">Pending</option>
                                    <option value="under_review">Under Review</option>
                                    <option value="verified">Verified</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            </div>
                        </div>

                        <div className="admin-table-container">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>User</th>
                                        <th>Document Type</th>
                                        <th>Document #</th>
                                        <th>Status</th>
                                        <th>Submitted</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {kycDocuments.map((doc) => (
                                        <tr key={doc.id}>
                                            <td>
                                                <div className="user-cell">
                                                    <strong>{doc.user_name}</strong>
                                                    <span>{doc.user_email}</span>
                                                </div>
                                            </td>
                                            <td className="doc-type">
                                                {doc.document_type.replace('_', ' ').toUpperCase()}
                                            </td>
                                            <td>{doc.document_number || '-'}</td>
                                            <td>
                                                <span className={`badge badge-${getStatusBadge(doc.status)}`}>
                                                    {doc.status.replace('_', ' ')}
                                                </span>
                                            </td>
                                            <td>{formatDate(doc.created_at)}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <a
                                                        href={`http://localhost:8000${doc.file_url}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="btn btn-ghost btn-sm"
                                                    >
                                                        👁️ View
                                                    </a>
                                                    {doc.status === 'pending' && (
                                                        <>
                                                            <button
                                                                className="btn btn-success btn-sm"
                                                                onClick={() => handleVerifyKYC(doc.id)}
                                                            >
                                                                ✅ Verify
                                                            </button>
                                                            <button
                                                                className="btn btn-error btn-sm"
                                                                onClick={() => handleRejectKYC(doc.id)}
                                                            >
                                                                ❌ Reject
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {kycDocuments.length === 0 && (
                                <div className="empty-state">
                                    <span>📄</span>
                                    <p>No KYC documents to review</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Users Tab */}
                {activeTab === 'users' && (
                    <div className="admin-section">
                        <div className="admin-section-header">
                            <h2>👥 User Management</h2>
                            <div className="admin-filters">
                                <select
                                    value={userRoleFilter}
                                    onChange={(e) => setUserRoleFilter(e.target.value)}
                                    className="admin-select"
                                >
                                    <option value="">All Roles</option>
                                    <option value="influencer">Influencers</option>
                                    <option value="advertiser">Brands</option>
                                    <option value="admin">Admins</option>
                                </select>
                            </div>
                        </div>

                        <div className="admin-table-container">
                            <table className="admin-table">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>User</th>
                                        <th>Role</th>
                                        <th>Status</th>
                                        <th>Verified</th>
                                        <th>Joined</th>
                                        <th>Last Login</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users
                                        .filter(u => !userRoleFilter || u.role === userRoleFilter)
                                        .map((u) => (
                                            <tr key={u.id}>
                                                <td>#{u.id}</td>
                                                <td>
                                                    <div className="user-cell">
                                                        <strong>{u.full_name}</strong>
                                                        <span>{u.email}</span>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className={`role-badge role-${u.role}`}>
                                                        {u.role === 'influencer' ? '🎨' : u.role === 'advertiser' ? '💼' : '👑'}
                                                        {' '}{u.role}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span className={`badge badge-${u.is_active ? 'success' : 'error'}`}>
                                                        {u.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </td>
                                                <td>
                                                    {u.is_verified ? (
                                                        <span className="verified-badge">✓ Verified</span>
                                                    ) : (
                                                        <span className="unverified-badge">Pending</span>
                                                    )}
                                                </td>
                                                <td>{formatDate(u.created_at)}</td>
                                                <td>{u.last_login ? formatDate(u.last_login) : 'Never'}</td>
                                                <td>
                                                    <div className="action-buttons">
                                                        {u.role !== 'admin' && (
                                                            <button
                                                                className={`btn btn-sm ${u.is_active ? 'btn-warning' : 'btn-success'}`}
                                                                onClick={() => handleToggleUserStatus(u.id, u.is_active)}
                                                            >
                                                                {u.is_active ? '⏸️ Deactivate' : '▶️ Activate'}
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Content Moderation Tab */}
                {activeTab === 'moderation' && (
                    <div className="admin-section">
                        <div className="admin-section-header">
                            <h2>🛡️ Content Moderation Queue</h2>
                        </div>

                        <div className="moderation-grid">
                            {moderationQueue.map((content) => (
                                <div key={content.id} className="moderation-card">
                                    <div className="moderation-header">
                                        <span className="content-type-badge">
                                            {content.content_type.replace('_', ' ')}
                                        </span>
                                        <span className={`badge badge-${getStatusBadge(content.status)}`}>
                                            {content.status}
                                        </span>
                                    </div>
                                    <div className="moderation-body">
                                        <p className="moderation-user">
                                            <strong>By:</strong> {content.user_name}
                                        </p>
                                        <p className="moderation-reason">
                                            <strong>Flagged:</strong> {content.flagged_reason}
                                        </p>
                                        <p className="moderation-date">
                                            {formatDate(content.created_at)}
                                        </p>
                                    </div>
                                    <div className="moderation-actions">
                                        <button
                                            className="btn btn-success btn-sm"
                                            onClick={() => handleApproveContent(content.id)}
                                        >
                                            ✅ Approve
                                        </button>
                                        <button
                                            className="btn btn-error btn-sm"
                                            onClick={() => handleRejectContent(content.id)}
                                        >
                                            ❌ Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {moderationQueue.length === 0 && (
                                <div className="empty-state full-width">
                                    <span>🎉</span>
                                    <p>No content pending moderation</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Disputes Tab */}
                {activeTab === 'disputes' && (
                    <div className="admin-section">
                        <div className="admin-section-header">
                            <h2>⚖️ Dispute Resolution</h2>
                            <div className="admin-filters">
                                <select
                                    value={disputeStatusFilter}
                                    onChange={(e) => setDisputeStatusFilter(e.target.value)}
                                    className="admin-select"
                                >
                                    <option value="">All Status</option>
                                    <option value="open">Open</option>
                                    <option value="investigating">Investigating</option>
                                    <option value="resolved">Resolved</option>
                                    <option value="closed">Closed</option>
                                </select>
                            </div>
                        </div>

                        <div className="disputes-list">
                            {disputes
                                .filter(d => !disputeStatusFilter || d.status === disputeStatusFilter)
                                .map((dispute) => (
                                    <div key={dispute.id} className="dispute-card">
                                        <div className="dispute-header">
                                            <div className="dispute-ticket">
                                                <span className="ticket-id">{dispute.ticket_id}</span>
                                                <span className={`priority-badge priority-${dispute.priority}`}>
                                                    {dispute.priority.toUpperCase()}
                                                </span>
                                            </div>
                                            <span className={`badge badge-${getStatusBadge(dispute.status)}`}>
                                                {dispute.status}
                                            </span>
                                        </div>
                                        <div className="dispute-body">
                                            <div className="dispute-parties">
                                                <div className="party reporter">
                                                    <span className="party-label">Reporter:</span>
                                                    <span className="party-name">{dispute.reporter_name}</span>
                                                </div>
                                                <span className="vs">vs</span>
                                                <div className="party reported">
                                                    <span className="party-label">Reported:</span>
                                                    <span className="party-name">{dispute.reported_name}</span>
                                                </div>
                                            </div>
                                            <div className="dispute-details">
                                                <p className="dispute-category">
                                                    <strong>Category:</strong> {dispute.category}
                                                </p>
                                                <p className="dispute-description">{dispute.description}</p>
                                            </div>
                                            <p className="dispute-date">
                                                Opened: {formatDate(dispute.created_at)}
                                            </p>
                                        </div>
                                        <div className="dispute-actions">
                                            {dispute.status === 'open' && (
                                                <button
                                                    className="btn btn-info btn-sm"
                                                    onClick={() => handleUpdateDispute(dispute.id, 'investigating')}
                                                >
                                                    🔍 Investigate
                                                </button>
                                            )}
                                            {dispute.status === 'investigating' && (
                                                <button
                                                    className="btn btn-success btn-sm"
                                                    onClick={() => handleUpdateDispute(dispute.id, 'resolved')}
                                                >
                                                    ✅ Resolve
                                                </button>
                                            )}
                                            {(dispute.status === 'resolved' || dispute.status === 'investigating') && (
                                                <button
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => handleUpdateDispute(dispute.id, 'closed')}
                                                >
                                                    📁 Close
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            {disputes.filter(d => !disputeStatusFilter || d.status === disputeStatusFilter).length === 0 && (
                                <div className="empty-state">
                                    <span>✨</span>
                                    <p>No disputes found</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Settings Tab */}
                {activeTab === 'settings' && (
                    <div className="admin-section">
                        <div className="admin-section-header">
                            <h2>⚙️ Platform Settings</h2>
                        </div>

                        <div className="settings-grid">
                            <div className="settings-card">
                                <h3>💰 Commission Settings</h3>
                                <div className="settings-form">
                                    <div className="form-group">
                                        <label>Platform Commission (%)</label>
                                        <input type="number" defaultValue="10" min="0" max="50" />
                                    </div>
                                    <div className="form-group">
                                        <label>Minimum Withdrawal (₹)</label>
                                        <input type="number" defaultValue="500" min="100" />
                                    </div>
                                    <button className="btn btn-primary">Save Changes</button>
                                </div>
                            </div>

                            <div className="settings-card">
                                <h3>🔐 KYC Settings</h3>
                                <div className="settings-form">
                                    <div className="form-group">
                                        <label>Auto-approve threshold (days)</label>
                                        <input type="number" defaultValue="7" min="1" max="30" />
                                    </div>
                                    <div className="form-group checkbox-group">
                                        <input type="checkbox" id="requireKYC" defaultChecked />
                                        <label htmlFor="requireKYC">Require KYC for campaigns</label>
                                    </div>
                                    <button className="btn btn-primary">Save Changes</button>
                                </div>
                            </div>

                            <div className="settings-card">
                                <h3>📧 Email Templates</h3>
                                <div className="settings-form">
                                    <div className="form-group">
                                        <label>Welcome Email</label>
                                        <button className="btn btn-ghost">Edit Template</button>
                                    </div>
                                    <div className="form-group">
                                        <label>KYC Approved</label>
                                        <button className="btn btn-ghost">Edit Template</button>
                                    </div>
                                    <div className="form-group">
                                        <label>KYC Rejected</label>
                                        <button className="btn btn-ghost">Edit Template</button>
                                    </div>
                                </div>
                            </div>

                            <div className="settings-card">
                                <h3>🛡️ Security Settings</h3>
                                <div className="settings-form">
                                    <div className="form-group checkbox-group">
                                        <input type="checkbox" id="require2FA" />
                                        <label htmlFor="require2FA">Require 2FA for admins</label>
                                    </div>
                                    <div className="form-group checkbox-group">
                                        <input type="checkbox" id="loginAlerts" defaultChecked />
                                        <label htmlFor="loginAlerts">Send login alerts</label>
                                    </div>
                                    <button className="btn btn-primary">Save Changes</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
};

export default AdminDashboard;
