import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { UserRole } from '../types';
import './Dashboard.css';

const Dashboard: React.FC = () => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const authStore = useAuthStore();
    const [ready, setReady] = useState(false);

    // Real stats from API - MUST be declared before any conditional returns
    const [dashboardStats, setDashboardStats] = useState({
        activeCampaigns: 0,
        totalEarnings: 0,
        totalBudget: 0,
        influencersHired: 0,
        profileViews: 0,
        avgEngagement: 0
    });

    // Get user from store or localStorage
    const getUser = useCallback(() => {
        if (authStore.user) return authStore.user;

        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                return JSON.parse(storedUser);
            } catch (e) {
                return null;
            }
        }
        return null;
    }, [authStore.user]);

    const user = getUser();
    const isAuthenticated = authStore.isAuthenticated || !!localStorage.getItem('access_token');

    // Handler functions defined before conditional returns
    const handleLogout = useCallback(() => {
        authStore.logout();
        navigate('/login');
    }, [authStore, navigate]);

    const handleLanguageChange = useCallback(async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const lang = e.target.value;
        i18n.changeLanguage(lang);
        try {
            await authStore.setLanguage(lang);
        } catch (e) {
            // Ignore language update error
        }
    }, [authStore, i18n]);

    // ALL useEffects MUST be before any conditional returns
    useEffect(() => {
        // Check auth after a short delay
        const timer = setTimeout(() => {
            if (!isAuthenticated) {
                navigate('/login');
            } else {
                setReady(true);
            }
        }, 100);

        return () => clearTimeout(timer);
    }, [isAuthenticated, navigate]);

    // Fetch stats effect - must be before conditional returns
    useEffect(() => {
        const fetchStats = async () => {
            const currentUser = getUser();
            if (!currentUser) return;

            try {
                if (currentUser.role === UserRole.ADVERTISER) {
                    // Fetch advertiser's campaigns
                    const response = await fetch('/api/v1/campaigns', {
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                        }
                    });
                    if (response.ok) {
                        const data = await response.json();
                        const campaigns = data.campaigns || data || [];
                        const activeCampaigns = campaigns.filter((c: any) => c.status === 'active' || c.status === 'open').length;
                        const totalBudget = campaigns.reduce((sum: number, c: any) => sum + (c.budget || 0), 0);
                        const totalSelected = campaigns.reduce((sum: number, c: any) => sum + (c.selected_influencers || 0), 0);
                        setDashboardStats(prev => ({
                            ...prev,
                            activeCampaigns,
                            totalBudget,
                            influencersHired: totalSelected
                        }));
                    }
                } else if (currentUser.role === UserRole.INFLUENCER) {
                    // Fetch influencer's campaigns
                    const response = await fetch('/api/v1/my-campaigns', {
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('access_token')}`
                        }
                    });
                    if (response.ok) {
                        const campaigns = await response.json();
                        const activeCampaigns = campaigns.filter((c: any) =>
                            c.status === 'active' || c.status === 'accepted' || c.status === 'invited'
                        ).length;
                        const totalEarnings = campaigns
                            .filter((c: any) => c.status === 'completed')
                            .reduce((sum: number, c: any) => sum + (c.agreed_price || 0), 0);
                        setDashboardStats(prev => ({
                            ...prev,
                            activeCampaigns,
                            totalEarnings
                        }));
                    }
                }
            } catch (error) {
                console.error('Failed to fetch dashboard stats:', error);
            }
        };

        if (ready) {
            fetchStats();
        }
    }, [ready, getUser]);

    // Calculate stats - this is not a hook, just a variable
    const stats = user?.role === UserRole.INFLUENCER
        ? [
            { label: t('activeCampaigns') || 'Active Campaigns', value: String(dashboardStats.activeCampaigns), icon: '📊' },
            { label: t('totalEarnings') || 'Total Earnings', value: `₹${dashboardStats.totalEarnings.toLocaleString()}`, icon: '💰' },
            { label: t('profileViews') || 'Profile Views', value: '1.2K', icon: '👁️' },
            { label: t('rating') || 'Rating', value: '4.8⭐', icon: '⭐' },
        ]
        : [
            { label: t('activeCampaigns') || 'Active Campaigns', value: String(dashboardStats.activeCampaigns), icon: '📊' },
            { label: t('totalBudget') || 'Total Budget', value: `₹${dashboardStats.totalBudget.toLocaleString()}`, icon: '💰' },
            { label: t('influencersHired') || 'Influencers Hired', value: String(dashboardStats.influencersHired), icon: '👥' },
            { label: t('avgEngagement') || 'Avg. Engagement', value: '4.2%', icon: '📈' },
        ];

    // Show loading while initializing - AFTER all hooks
    if (!ready) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-container container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div className="spinner" style={{ width: '50px', height: '50px', margin: '0 auto 1rem' }}></div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Loading your dashboard...</p>
                    </div>
                </div>
            </div>
        );
    }

    // Show error if no user - AFTER all hooks
    if (!user) {
        return (
            <div className="dashboard-page">
                <div className="dashboard-container container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '1rem' }}>Unable to load user data</p>
                        <button className="btn btn-primary" onClick={() => navigate('/login')}>
                            Go to Login
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            {/* Navigation */}
            <nav className="dashboard-nav">
                <div className="container nav-content">
                    <div
                        className="nav-logo"
                        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px' }}
                        onClick={() => navigate('/')}
                    >
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '64px', width: 'auto' }} />
                        <span className="gradient-text" style={{ fontWeight: '800', fontSize: '1.5rem' }}>Pleiadess</span>
                    </div>
                    <div className="nav-actions">
                        <select
                            className="language-select"
                            value={i18n.language}
                            onChange={handleLanguageChange}
                        >
                            <option value="en">🌐 English</option>
                            <option value="hi">🇮🇳 हिंदी</option>
                            <option value="ta">🇮🇳 தமிழ்</option>
                        </select>
                        <button className="btn btn-ghost" onClick={handleLogout}>
                            {t('logout') || 'Logout'} 🚪
                        </button>
                    </div>
                </div>
            </nav>

            <div className="dashboard-container container">
                {/* Welcome Section */}
                <div className="welcome-section">
                    <div className="welcome-content">
                        <h2>
                            {t('welcomeBack') || 'Welcome back'}, <span className="gradient-text">{user.full_name || user.email}</span>! 👋
                        </h2>
                        <p className="welcome-subtitle">
                            {user.role === UserRole.ADMIN
                                ? 'Manage your platform from the admin dashboard.'
                                : user.role === UserRole.INFLUENCER
                                    ? (t('influencerWelcome') || 'Ready to collaborate with amazing brands?')
                                    : (t('advertiserWelcome') || 'Ready to find perfect influencers for your brand?')}
                        </p>
                        {user.role === UserRole.ADMIN && (
                            <button
                                className="btn btn-primary"
                                style={{ marginTop: '1rem' }}
                                onClick={() => navigate('/admin')}
                            >
                                🛡️ Open Admin Dashboard
                            </button>
                        )}
                    </div>
                    <div className="welcome-badge">
                        <span className={`badge ${user.role === UserRole.INFLUENCER ? 'badge-primary' : user.role === UserRole.ADMIN ? 'badge-admin' : 'badge-secondary'}`}>
                            {user.role === UserRole.INFLUENCER ? '🎨 Creator' : user.role === UserRole.ADMIN ? '👑 Admin' : '💼 Brand'}
                        </span>
                        <span className={`badge ${user.is_verified ? 'badge-success' : 'badge-warning'}`}>
                            {user.is_verified ? '✓ Verified' : '⏳ Pending'}
                        </span>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="stats-grid">
                    {stats.map((stat, index) => {
                        // Determine click handler based on stat label
                        let clickHandler = () => { };
                        let isClickable = true;

                        if (stat.label.toLowerCase().includes('campaign')) {
                            // For influencers: go to my-campaigns to see their participation
                            // For brands: go to browse-campaigns to manage their campaigns
                            clickHandler = () => navigate(user.role === UserRole.INFLUENCER ? '/my-campaigns' : '/browse-campaigns');
                        } else if (stat.label.toLowerCase().includes('budget') || stat.label.toLowerCase().includes('earning')) {
                            clickHandler = () => navigate(user.role === UserRole.INFLUENCER ? '/earnings' : '/analytics');
                        } else if (stat.label.toLowerCase().includes('influencer')) {
                            clickHandler = () => navigate('/explore');
                        } else if (stat.label.toLowerCase().includes('view')) {
                            clickHandler = () => navigate('/analytics');
                        } else if (stat.label.toLowerCase().includes('rating')) {
                            isClickable = false; // Rating card not clickable
                        } else if (stat.label.toLowerCase().includes('engagement')) {
                            clickHandler = () => navigate('/analytics');
                        }

                        return (
                            <div
                                key={index}
                                className={`stat-card card ${isClickable ? 'stat-card-clickable' : ''}`}
                                onClick={isClickable ? clickHandler : undefined}
                                style={isClickable ? { cursor: 'pointer' } : {}}
                            >
                                <div className="stat-icon">{stat.icon}</div>
                                <div className="stat-info">
                                    <h3>{stat.value}</h3>
                                    <p>{stat.label}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Quick Actions */}
                <div className="quick-actions card">
                    <h3>{user.role === UserRole.INFLUENCER ? '🎨 Influencer Actions' : '💼 Brand Actions'}</h3>
                    <div className="actions-grid">
                        {user.role === UserRole.INFLUENCER ? (
                            <>
                                {/* INFLUENCER ONLY ACTIONS */}
                                <button className="action-btn action-btn-primary" onClick={() => navigate('/browse-campaigns')}>
                                    <span className="action-icon">🔍</span>
                                    <span>Browse Opportunities</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/campaign-invitations')}>
                                    <span className="action-icon">📩</span>
                                    <span>Campaign Invitations</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/my-campaigns')}>
                                    <span className="action-icon">📋</span>
                                    <span>My Campaigns</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/earnings')}>
                                    <span className="action-icon">💰</span>
                                    <span>Earnings</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/profile-wizard')}>
                                    <span className="action-icon">✨</span>
                                    <span>Edit Profile</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate(`/influencer/${user.id}`)}>
                                    <span className="action-icon">👤</span>
                                    <span>View My Profile</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/social-accounts')}>
                                    <span className="action-icon">🔗</span>
                                    <span>Link Social Media</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/kyc-documents')}>
                                    <span className="action-icon">📝</span>
                                    <span>Complete KYC</span>
                                </button>
                            </>
                        ) : (
                            <>
                                {/* ADVERTISER ONLY ACTIONS */}
                                <button className="action-btn action-btn-primary" onClick={() => navigate('/create-campaign')}>
                                    <span className="action-icon">➕</span>
                                    <span>Create Campaign</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/browse-campaigns')}>
                                    <span className="action-icon">📋</span>
                                    <span>Manage Campaigns</span>
                                </button>

                                <button className="action-btn" onClick={() => navigate('/explore')}>
                                    <span className="action-icon">🌟</span>
                                    <span>Explore Influencers</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/smart-match')}>
                                    <span className="action-icon">🤖</span>
                                    <span>Smart Match</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/analytics')}>
                                    <span className="action-icon">📊</span>
                                    <span>Analytics</span>
                                </button>
                                <button className="action-btn" onClick={() => navigate('/kyc-documents')}>
                                    <span className="action-icon">⚙️</span>
                                    <span>KYC & Settings</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* User Info Card */}
                <div className="user-info card">
                    <h3>Account Information</h3>
                    <div className="info-grid">
                        <div className="info-item">
                            <span className="info-label">📧 Email</span>
                            <span className="info-value">{user.email}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">👤 Role</span>
                            <span className="info-value">{user.role === UserRole.INFLUENCER ? 'Creator/Influencer' : 'Brand/Advertiser'}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">📅 Member Since</span>
                            <span className="info-value">{new Date(user.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">🌐 Language</span>
                            <span className="info-value">{user.preferred_language?.toUpperCase() || 'EN'}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
