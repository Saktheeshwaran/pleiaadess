import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Analytics.css';

const Analytics = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [timeRange, setTimeRange] = useState('30days');

    // Mock data for demo
    const stats = {
        totalCampaigns: 12,
        activeCampaigns: 3,
        totalSpent: 245000,
        totalReach: 1250000,
        totalEngagement: 45000,
        avgEngagementRate: 3.6,
        topPlatform: 'Instagram',
        conversionRate: 2.8
    };

    const recentCampaigns = [
        { id: 1, title: 'Summer Fashion Launch', status: 'active', reach: 250000, engagement: 8500, spent: 50000 },
        { id: 2, title: 'Tech Product Review', status: 'completed', reach: 180000, engagement: 6200, spent: 35000 },
        { id: 3, title: 'Food Festival Promo', status: 'active', reach: 320000, engagement: 12000, spent: 75000 },
        { id: 4, title: 'Fitness Challenge', status: 'draft', reach: 0, engagement: 0, spent: 0 },
    ];

    const formatNumber = (num: number) => {
        if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
        if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
        return num.toString();
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <div className="analytics-container">
            <div className="analytics-header">
                <div className="nav-logo" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
                    <img src="/logo.png" alt="Pleiadess" className="logo-img" style={{ height: '64px' }} />
                    <span className="gradient-text">Pleiadess</span>
                </div>
                <div className="header-content">
                    <div>
                        <h1>📊 {t('analytics') || 'Analytics Dashboard'}</h1>
                        <p className="subtitle">
                            {t('analyticsDesc') || 'Track your campaign performance and ROI'}
                        </p>
                    </div>
                    <select
                        className="select time-select"
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                    >
                        <option value="7days">Last 7 Days</option>
                        <option value="30days">Last 30 Days</option>
                        <option value="90days">Last 90 Days</option>
                        <option value="year">This Year</option>
                    </select>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="stats-grid">
                <div className="stat-card primary">
                    <div className="stat-icon">📈</div>
                    <div className="stat-info">
                        <h3>Total Campaigns</h3>
                        <p className="stat-value">{stats.totalCampaigns}</p>
                        <p className="stat-label">{stats.activeCampaigns} active</p>
                    </div>
                </div>

                <div className="stat-card success">
                    <div className="stat-icon">👥</div>
                    <div className="stat-info">
                        <h3>Total Reach</h3>
                        <p className="stat-value">{formatNumber(stats.totalReach)}</p>
                        <p className="stat-label">people reached</p>
                    </div>
                </div>

                <div className="stat-card warning">
                    <div className="stat-icon">💬</div>
                    <div className="stat-info">
                        <h3>Engagement</h3>
                        <p className="stat-value">{formatNumber(stats.totalEngagement)}</p>
                        <p className="stat-label">{stats.avgEngagementRate}% avg rate</p>
                    </div>
                </div>

                <div className="stat-card info">
                    <div className="stat-icon">💰</div>
                    <div className="stat-info">
                        <h3>Total Spent</h3>
                        <p className="stat-value">{formatCurrency(stats.totalSpent)}</p>
                        <p className="stat-label">this period</p>
                    </div>
                </div>
            </div>

            {/* Performance Metrics */}
            <div className="metrics-section">
                <h2>📈 Performance Metrics</h2>
                <div className="metrics-grid">
                    <div className="metric-card">
                        <div className="metric-header">
                            <span className="metric-icon">🎯</span>
                            <span className="metric-title">Conversion Rate</span>
                        </div>
                        <div className="metric-value">{stats.conversionRate}%</div>
                        <div className="metric-bar">
                            <div className="metric-fill" style={{ width: `${stats.conversionRate * 10}%` }}></div>
                        </div>
                    </div>

                    <div className="metric-card">
                        <div className="metric-header">
                            <span className="metric-icon">⭐</span>
                            <span className="metric-title">Engagement Rate</span>
                        </div>
                        <div className="metric-value">{stats.avgEngagementRate}%</div>
                        <div className="metric-bar">
                            <div className="metric-fill success" style={{ width: `${stats.avgEngagementRate * 10}%` }}></div>
                        </div>
                    </div>

                    <div className="metric-card">
                        <div className="metric-header">
                            <span className="metric-icon">📱</span>
                            <span className="metric-title">Top Platform</span>
                        </div>
                        <div className="metric-value">{stats.topPlatform}</div>
                        <p className="metric-note">Best performing</p>
                    </div>
                </div>
            </div>

            {/* Recent Campaigns */}
            <div className="campaigns-section">
                <div className="section-header">
                    <h2>🚀 Recent Campaigns</h2>
                    <button className="btn btn-primary btn-sm" onClick={() => navigate('/create-campaign')}>
                        ➕ New Campaign
                    </button>
                </div>

                <div className="campaigns-table">
                    <div className="table-header">
                        <span>Campaign</span>
                        <span>Status</span>
                        <span>Reach</span>
                        <span>Engagement</span>
                        <span>Spent</span>
                    </div>
                    {recentCampaigns.map(campaign => (
                        <div key={campaign.id} className="table-row">
                            <span className="campaign-title">{campaign.title}</span>
                            <span>
                                <span className={`badge badge-${campaign.status === 'active' ? 'success' :
                                    campaign.status === 'completed' ? 'info' : 'warning'
                                    }`}>
                                    {campaign.status}
                                </span>
                            </span>
                            <span>{formatNumber(campaign.reach)}</span>
                            <span>{formatNumber(campaign.engagement)}</span>
                            <span>{formatCurrency(campaign.spent)}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Quick Insights */}
            <div className="insights-section">
                <h2>💡 Quick Insights</h2>
                <div className="insights-grid">
                    <div className="insight-card">
                        <div className="insight-icon">🌟</div>
                        <div className="insight-content">
                            <h4>Best Performing Day</h4>
                            <p>Wednesdays show 23% higher engagement</p>
                        </div>
                    </div>
                    <div className="insight-card">
                        <div className="insight-icon">📸</div>
                        <div className="insight-content">
                            <h4>Content Type</h4>
                            <p>Reels outperform posts by 45%</p>
                        </div>
                    </div>
                    <div className="insight-card">
                        <div className="insight-icon">🎯</div>
                        <div className="insight-content">
                            <h4>Audience Growth</h4>
                            <p>+12% follower increase this month</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
