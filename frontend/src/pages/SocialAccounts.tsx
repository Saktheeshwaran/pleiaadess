import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import {
    socialAccountService,
    SocialPlatform,
    getSocialPlatformIcon,
    getSocialPlatformColor,
    formatFollowerCount,
    formatEngagementRate,
} from '../services/kycService';
import type { SocialAccount } from '../services/kycService';
import './SocialAccounts.css';

const SocialAccounts = () => {
    const { t, i18n } = useTranslation();
    useEffect(() => {
        console.log('Current language:', i18n.language);
        console.log('Translation test (socialProfilePreview):', t('socialProfilePreview'));
    }, [i18n.language, t]);
    const navigate = useNavigate();
    const [accounts, setAccounts] = useState<SocialAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [showAddForm, setShowAddForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [fetching, setFetching] = useState(false);
    const [refreshing, setRefreshing] = useState<number | null>(null);

    // Form state
    const [platform, setPlatform] = useState<SocialPlatform>(SocialPlatform.instagram);
    const [handle, setHandle] = useState('');
    const [profileUrl, setProfileUrl] = useState('');
    const [followers, setFollowers] = useState('');
    const [engagementRate, setEngagementRate] = useState('');
    const [fetchedData, setFetchedData] = useState<any>(null);

    useEffect(() => {
        loadAccounts();
    }, []);

    const loadAccounts = async () => {
        try {
            setLoading(true);
            const data = await socialAccountService.getMyAccounts();
            // Ensure accounts is always an array, even if API returns null/undefined
            setAccounts(Array.isArray(data) ? data : []);
        } catch (error: any) {
            // Don't show error on initial load - just show empty state
            console.log('Could not load accounts:', error);
            setAccounts([]);
        } finally {
            setLoading(false);
            // If no accounts, show add form automatically
            if (showAddForm === false && (!accounts || accounts.length === 0)) {
                setShowAddForm(true);
            }
        }
    };

    const handleAddAccount = async (e: React.FormEvent) => {
        e.preventDefault();

        // 🔥 IF INSTAGRAM → USE GRAPH API (OAUTH) UNLESS MANUAL FETCH IS ALREADY WORKING
        // if (platform === SocialPlatform.INSTAGRAM && !handle.trim()) {
        //    let baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
        //
        //    // Avoid double /api/v1 if the env variable already includes it
        //    const redirectPath = '/auth/oauth/facebook';
        //    const fullUrl = baseUrl.endsWith('/api/v1')
        //        ? `${baseUrl}${redirectPath}`
        //        : `${baseUrl}/api/v1${redirectPath}`;
        //
        //    window.location.href = fullUrl;
        //    return;
        // }

        // 🔽 Other platforms (YouTube, TikTok etc) – manual flow
        if (!handle.trim()) {
            toast.error(t('pleaseEnterHandle') || 'Please enter account handle');
            return;
        }

        try {
            setSubmitting(true);

            // Debug logging
            console.log('🔍 Attempting to link account...');
            console.log('Platform:', platform);
            console.log('Handle:', handle.trim().replace(/^@/, ''));
            console.log('Profile URL:', profileUrl.trim() || fetchedData?.profile_url || undefined);
            console.log('Followers:', followers ? parseInt(followers) : (fetchedData?.followers || 0));
            console.log('Engagement Rate:', engagementRate ? parseFloat(engagementRate) : (fetchedData?.engagement_rate || 0));
            console.log('Fetched Data:', fetchedData);

            const accountData = {
                platform,
                handle: handle.trim().replace(/^@/, ''), // Always strip @ for backend
                profile_url: profileUrl.trim() || fetchedData?.profile_url || undefined,
                followers: followers ? parseInt(followers) : (fetchedData?.followers || 0),
                engagement_rate: engagementRate ? parseFloat(engagementRate) : (fetchedData?.engagement_rate || 0),
            };

            console.log('📤 Sending account data:', accountData);

            const result = await socialAccountService.linkAccount(accountData);

            console.log('✅ Account linked successfully:', result);

            toast.success(t('accountLinked') || 'Account linked successfully!');
            setShowAddForm(false);
            // Reset form
            setHandle('');
            setProfileUrl('');
            setFollowers('');
            setEngagementRate('');
            setFetchedData(null);

            console.log('🔄 Reloading accounts...');
            await loadAccounts();
        } catch (error: any) {
            console.error('❌ Error linking account:', error);
            console.error('Error response:', error.response);
            console.error('Error data:', error.response?.data);
            console.error('Error detail:', error.response?.data?.detail);

            const errorMessage = error.response?.data?.detail || error.message || 'Failed to link account';
            toast.error(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };


    const handleUnlink = async (accountId: number) => {
        if (!confirm(t('confirmUnlink') || 'Are you sure you want to unlink this account?')) {
            return;
        }

        try {
            await socialAccountService.unlinkAccount(accountId);
            toast.success(t('accountUnlinked') || 'Account unlinked');
            await loadAccounts();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || t('failedToUnlink') || 'Failed to unlink account');
        }
    };

    const handleRefreshAccount = async (account: SocialAccount) => {
        try {
            setRefreshing(account.id);
            console.log('🔄 Refreshing account:', account.platform, account.handle);

            // Fetch fresh data from the API
            const profileUrl = account.profile_url || `https://www.${account.platform}.com/${account.handle}`;
            const freshData = await socialAccountService.fetchProfile(profileUrl, account.platform);

            console.log('✅ Fresh data received:', freshData);

            // Update the account with fresh data
            await socialAccountService.updateAccount(account.id, {
                followers: freshData.followers || account.followers,
                engagement_rate: freshData.engagement_rate || account.engagement_rate,
                profile_url: freshData.profile_url || account.profile_url,
            });

            toast.success(t('accountRefreshed') || 'Account data refreshed!');
            await loadAccounts();
        } catch (error: any) {
            console.error('Refresh error:', error);
            toast.error(error.response?.data?.detail || t('failedToRefresh') || 'Failed to refresh account data');
        } finally {
            setRefreshing(null);
        }
    };

    if (loading) {
        return (
            <div className="social-container">
                <div className="social-loading">
                    <div className="spinner"></div>
                    <p>{t('loadingAccounts') || 'Loading accounts...'}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="social-container">
            <div className="social-header">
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
                        ← {t('back') || 'Back'}
                    </button>
                </div>
                <h1>📱 {t('socialMediaAccounts') || 'Social Media Accounts'}</h1>
                <p className="social-subtitle">
                    {t('socialSubtitle') || 'Link your social media accounts to showcase your reach'}
                </p>
            </div>

            {/* Add Account Button */}
            {!showAddForm && (
                <button
                    className="btn btn-primary btn-lg add-account-btn"
                    onClick={() => setShowAddForm(true)}
                >
                    ➕ {t('linkNewAccount') || 'Link New Account'}
                </button>
            )}

            {/* Add Account Form */}
            {showAddForm && (
                <div className="add-account-card">
                    <div className="card-header-flex">
                        <h2>{t('linkSocialAccount') || 'Link Social Account'}</h2>
                        <button
                            className="btn-close"
                            onClick={() => setShowAddForm(false)}
                            disabled={submitting}
                        >
                            ✕
                        </button>
                    </div>

                    <form onSubmit={handleAddAccount}>
                        <div className="form-group">
                            <label className="input-label">{t('platform') || 'Platform'}</label>
                            <select
                                className="select platform-select"
                                value={platform}
                                onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                                disabled={submitting}
                            >
                                {Object.values(SocialPlatform).map((p) => (
                                    <option key={p} value={p}>
                                        {getSocialPlatformIcon(p)} {p.charAt(0).toUpperCase() + p.slice(1)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {platform === SocialPlatform.instagram && (
                            <div className="info-alert" style={{
                                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                                border: '1px solid rgba(56, 189, 248, 0.3)',
                                borderRadius: '8px',
                                padding: '0.75rem',
                                marginBottom: '1rem',
                                fontSize: '0.9rem',
                                color: 'var(--text-secondary)'
                            }}>
                                💡 <strong>Note:</strong> If the "Official" link fails (i.e., Facebook error), simply enter your <strong>Username</strong> or <strong>Profile URL</strong> below to link manually via RapidAPI.
                            </div>
                        )}

                        <div className="form-group">
                            <label className="input-label">{t('accountHandle') || 'Account Handle'} *</label>
                            <input
                                type="text"
                                className="input"
                                placeholder="@username"
                                value={handle}
                                onChange={(e) => setHandle(e.target.value)}
                                onBlur={async () => {
                                    if (handle) {
                                        try {
                                            setFetching(true);
                                            console.log('🔍 Fetching profile for:', handle, 'Platform:', platform);
                                            const data = await socialAccountService.fetchProfile(handle, platform);
                                            console.log('📥 Fetched profile data:', data);

                                            if (data) {
                                                setFetchedData(data); // Store full data for display

                                                // Extract and set the username/handle - keep @ for Instagram
                                                let cleanHandle = data.username || handle;
                                                if (platform === SocialPlatform.instagram && !cleanHandle.startsWith('@')) {
                                                    cleanHandle = '@' + cleanHandle.replace(/^@/, '');
                                                } else if (platform !== SocialPlatform.instagram) {
                                                    cleanHandle = cleanHandle.replace(/^@/, '');
                                                }
                                                console.log('✅ Setting handle to:', cleanHandle);
                                                setHandle(cleanHandle);

                                                if (data.followers !== undefined && data.followers !== null) {
                                                    console.log('✅ Setting followers to:', data.followers);
                                                    setFollowers(data.followers.toString());
                                                }
                                                if (data.engagement_rate) {
                                                    console.log('✅ Setting engagement rate to:', data.engagement_rate);
                                                    setEngagementRate(data.engagement_rate.toString());
                                                }
                                                if (data.profile_url) {
                                                    console.log('✅ Setting profile URL to:', data.profile_url);
                                                    setProfileUrl(data.profile_url);
                                                }

                                                if (data.success) {
                                                    toast.success(t('dataFetched') || `${platform.charAt(0).toUpperCase() + platform.slice(1)} data found!`);
                                                } else {
                                                    toast.error(data.error || t('extractHandleOnly') || 'Could not fetch live stats, handle extracted only');
                                                }
                                            }
                                        } catch (err) {
                                            console.error('Fetch error:', err);
                                            toast.error(t('connectionError') || 'Connection error, please try again later');
                                        } finally {
                                            setFetching(false);
                                        }
                                    }
                                }}
                                disabled={submitting || fetching}
                                required={platform !== SocialPlatform.instagram}
                            />
                            {fetching && (
                                <div style={{ marginTop: '0.5rem', color: 'var(--primary)', fontSize: '0.9rem' }}>
                                    <span className="spinner-small inline-spinner" style={{ marginRight: '0.5rem' }} />
                                    {platform === SocialPlatform.instagram ? t('fetchingInstagram', 'Fetching Instagram data...') : t('fetchingYouTube', 'Fetching channel data...')}
                                </div>
                            )}
                        </div>

                        {/* Display Fetched Social Profile Data */}
                        {fetchedData && fetchedData.success && (
                            <div className="preview-card-v2" style={{
                                background: platform === SocialPlatform.youtube
                                    ? 'linear-gradient(135deg, #FF0000 0%, #CC0000 100%)'
                                    : platform === SocialPlatform.instagram ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                            }}>
                                <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                        {t('socialProfilePreview', `${platform} Profile Preview`)}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                                    {fetchedData.profile_image && (
                                        <img
                                            src={fetchedData.profile_image}
                                            alt={fetchedData.username}
                                            className="profile-avatar-rich"
                                        />
                                    )}
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700' }}>
                                            {platform === SocialPlatform.youtube ? '' : '@'}{fetchedData.username}
                                            {fetchedData.is_verified && <span style={{ marginLeft: '0.5rem' }}>✓</span>}
                                        </h3>
                                        {fetchedData.display_name && (
                                            <p style={{ margin: '0.25rem 0 0 0', opacity: 0.9, fontSize: '0.9rem' }}>
                                                {fetchedData.display_name}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="rich-stats-grid">
                                    <div className="rich-stat-item">
                                        <div className="rich-stat-value">
                                            {fetchedData.followers?.toLocaleString() || '0'}
                                        </div>
                                        <div className="rich-stat-label">
                                            {platform === SocialPlatform.youtube ? t('subscribers', 'Subscribers') : t('followers', 'Followers')}
                                        </div>
                                    </div>
                                    {platform !== SocialPlatform.youtube && (
                                        <div className="rich-stat-item">
                                            <div className="rich-stat-value">
                                                {fetchedData.following?.toLocaleString() || '0'}
                                            </div>
                                            <div className="rich-stat-label">{t('following', 'Following')}</div>
                                        </div>
                                    )}
                                    <div className="rich-stat-item">
                                        <div className="rich-stat-value">
                                            {fetchedData.posts_count?.toLocaleString() || '0'}
                                        </div>
                                        <div className="rich-stat-label">
                                            {platform === SocialPlatform.youtube ? t('videos', 'Videos') : t('posts', 'Posts')}
                                        </div>
                                    </div>
                                </div>

                                {fetchedData.bio && (
                                    <div className="rich-bio">
                                        {fetchedData.bio}
                                    </div>
                                )}

                                <div style={{
                                    marginTop: '1rem',
                                    fontSize: '0.75rem',
                                    opacity: 0.8,
                                    textAlign: 'center'
                                }}>
                                    {t('dataFetchedViaAPI', `✓ Data fetched via official ${platform} API`)}
                                </div>
                            </div>
                        )}

                        <div className="form-group">
                            <label className="input-label">
                                {t('profileUrl') || 'Profile URL'} <span className="optional">({t('optional') || 'Optional'})</span>
                            </label>
                            <div className="input-with-button">
                                <input
                                    type="url"
                                    className="input"
                                    placeholder="https://..."
                                    value={profileUrl}
                                    onChange={(e) => setProfileUrl(e.target.value)}
                                    onBlur={async () => {
                                        if (profileUrl && profileUrl.startsWith('http')) {
                                            try {
                                                setFetching(true);
                                                const data = await socialAccountService.fetchProfile(profileUrl, platform);
                                                if (data) {
                                                    const cleanHandle = data.username?.replace(/^@/, '');
                                                    if (cleanHandle) {
                                                        setHandle(cleanHandle);
                                                        try {
                                                            const autoLinkData = {
                                                                platform,
                                                                handle: cleanHandle,
                                                                profile_url: profileUrl,
                                                                followers: data.followers || 0,
                                                                engagement_rate: data.engagement_rate || 0,
                                                                profile_picture: data.profile_image
                                                            };
                                                            await socialAccountService.linkAccount(autoLinkData);
                                                        } catch (linkError) {
                                                            console.error('Auto-linking failed:', linkError);
                                                            toast.error(t('autoLinkFailed') || 'Auto-linking failed, please try manual entry.');
                                                        }
                                                    }

                                                    if (data.followers) setFollowers(data.followers.toString());
                                                    if (data.engagement_rate) setEngagementRate(data.engagement_rate.toString());

                                                    if (data.success) {
                                                        toast.success(t('dataFetched') || 'Profile data fetched!');
                                                    } else {
                                                        toast.error(data.error || 'Could not fetch live stats, handle extracted only');
                                                    }
                                                }
                                            } catch (err) {
                                                console.error('Fetch error:', err);
                                            } finally {
                                                setFetching(false);
                                            }
                                        }
                                    }}
                                    disabled={submitting || fetching}
                                />
                                {fetching && <span className="spinner-small inline-spinner" />}
                            </div>
                            <p className="input-hint">{t('urlHint') || 'Paste your profile link and we\'ll try to fetch stats automatically'}</p>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label className="input-label">
                                    {t('followers') || 'Followers'} <span className="optional">({t('optional') || 'Optional'})</span>
                                </label>
                                <input
                                    type="number"
                                    className="input"
                                    placeholder="0"
                                    value={followers}
                                    onChange={(e) => setFollowers(e.target.value)}
                                    disabled={submitting}
                                    min="0"
                                />
                            </div>

                            <div className="form-group">
                                <label className="input-label">
                                    {t('engagementRate') || 'Engagement Rate'} (%) <span className="optional">({t('optional') || 'Optional'})</span>
                                </label>
                                <input
                                    type="number"
                                    className="input"
                                    placeholder="0.0"
                                    value={engagementRate}
                                    onChange={(e) => setEngagementRate(e.target.value)}
                                    disabled={submitting}
                                    min="0"
                                    max="100"
                                    step="any"
                                />
                            </div>
                        </div>

                        <div className="form-actions">
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={() => setShowAddForm(false)}
                                disabled={submitting}
                            >
                                {t('cancel') || 'Cancel'}
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary btn-submit"
                                disabled={submitting}
                            >
                                {submitting ? (
                                    <span className="spinner-small" />
                                ) : (
                                    <>
                                        <span className="icon">🔗</span>
                                        {t('saveLinkedAccount') || 'Save Account'}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div >
            )}

            {/* Accounts List */}
            <div className="accounts-section">
                <h2>{t('linkedAccounts') || 'Linked Accounts'} ({accounts.length})</h2>

                {accounts.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📱</div>
                        <p>{t('noAccounts') || 'No accounts linked yet'}</p>
                        <p className="empty-hint">{t('linkFirstAccount') || 'Link your first social media account above'}</p>
                    </div>
                ) : (
                    <div className="accounts-grid">
                        {accounts.map((account) => (
                            <div
                                key={account.id}
                                className="account-card rich-card"
                            >
                                <div className="account-rich-header" style={{
                                    background: account.platform === SocialPlatform.youtube
                                        ? 'linear-gradient(135deg, #FF0000 0%, #CC0000 100%)'
                                        : account.platform === SocialPlatform.instagram ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                }}>
                                    <div className="account-main-info" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        {account.profile_picture ? (
                                            <img
                                                src={account.profile_picture}
                                                alt={account.handle}
                                                style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                                            />
                                        ) : (
                                            <div className="platform-icon-wrapper" style={{ color: getSocialPlatformColor(account.platform) }}>
                                                {getSocialPlatformIcon(account.platform)}
                                            </div>
                                        )}
                                        <div className="account-details">
                                            <h4 className="account-handle">{account.handle}</h4>
                                            <span className="account-platform">{account.platform}</span>
                                        </div>
                                    </div>
                                    {account.is_verified && <span className="verified-badge">✓</span>}
                                </div>

                                <div className="account-rich-content" style={{ borderColor: getSocialPlatformColor(account.platform) }}>
                                    <div className="rich-stats-grid">
                                        <div className="rich-stat-item" style={{ color: 'var(--text-primary)' }}>
                                            <div className="rich-stat-value" style={{ color: getSocialPlatformColor(account.platform) }}>
                                                {formatFollowerCount(account.followers)}
                                            </div>
                                            <div className="rich-stat-label">
                                                {account.platform === SocialPlatform.youtube ? t('subscribers') : t('followers')}
                                            </div>
                                        </div>
                                        <div className="rich-stat-item" style={{ color: 'var(--text-primary)' }}>
                                            <div className="rich-stat-value" style={{ color: getSocialPlatformColor(account.platform) }}>
                                                {formatEngagementRate(account.engagement_rate)}
                                            </div>
                                            <div className="rich-stat-label">{t('engagement')}</div>
                                        </div>
                                    </div>

                                    <div className="account-footer" style={{ marginTop: '1.5rem' }}>
                                        <span className="account-date">
                                            {t('linked')}: {new Date(account.created_at).toLocaleDateString()}
                                        </span>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            {account.profile_url && (
                                                <a
                                                    href={account.profile_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.5rem' }}
                                                >
                                                    🔗
                                                </a>
                                            )}
                                            <button
                                                className="btn btn-primary btn-sm"
                                                onClick={() => handleRefreshAccount(account)}
                                                disabled={refreshing === account.id}
                                                style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.5rem 0.75rem', backgroundColor: 'var(--primary)', color: 'white', zIndex: 10 }}
                                            >
                                                {refreshing === account.id ? (
                                                    <>
                                                        <div className="spinner" style={{ width: '14px', height: '14px', borderWidth: '2px', borderColor: 'white', borderTopColor: 'transparent' }}></div>
                                                        {t('refreshing') || 'Refreshing...'}
                                                    </>
                                                ) : (
                                                    <>🔄 {t('refresh') || 'Refresh'}</>
                                                )}
                                            </button>
                                            <button
                                                className="btn-unlink"
                                                onClick={() => handleUnlink(account.id)}
                                            >
                                                🔓 {t('unlink')}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div >
    );
};

export default SocialAccounts;
