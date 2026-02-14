import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { profileService } from '../services/kycService';
import type { ProfileCompletenessScore } from '../services/kycService';
import './ProfileCompleteness.css';

const ProfileCompleteness = () => {
    const { t } = useTranslation();
    const [score, setScore] = useState<ProfileCompletenessScore | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadCompletenessScore();
    }, []);

    const loadCompletenessScore = async () => {
        try {
            setLoading(true);
            const data = await profileService.getCompletenessScore();
            setScore(data);
        } catch (error) {
            console.error('Failed to load completeness score:', error);
        } finally {
            setLoading(false);
        }
    };

    const getScoreColor = (score: number): string => {
        if (score >= 80) return '#10b981'; // Green
        if (score >= 50) return '#f59e0b'; // Orange
        return '#ef4444'; // Red
    };

    const getScoreLabel = (score: number): string => {
        if (score >= 80) return t('excellent') || 'Excellent';
        if (score >= 50) return t('good') || 'Good';
        if (score >= 25) return t('fair') || 'Fair';
        return t('incomplete') || 'Incomplete';
    };

    if (loading) {
        return (
            <div className="completeness-card">
                <div className="completeness-loading">
                    <div className="spinner"></div>
                    <p>{t('loadingProfile') || 'Loading profile...'}</p>
                </div>
            </div>
        );
    }

    if (!score) {
        return null;
    }

    const strokeDasharray = 2 * Math.PI * 70; // radius = 70
    const strokeDashoffset = strokeDasharray - (strokeDasharray * score.total_score) / 100;

    return (
        <div className="completeness-card">
            <div className="completeness-header">
                <h3>{t('profileCompleteness') || 'Profile Completeness'}</h3>
            </div>

            <div className="completeness-circle-container">
                <svg className="completeness-circle" viewBox="0 0 160 160">
                    {/* Background circle */}
                    <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke="var(--border-color)"
                        strokeWidth="12"
                    />
                    {/* Progress circle */}
                    <circle
                        cx="80"
                        cy="80"
                        r="70"
                        fill="none"
                        stroke={getScoreColor(score.total_score)}
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        transform="rotate(-90 80 80)"
                        className="completeness-progress"
                    />
                </svg>
                <div className="completeness-score">
                    <div className="completeness-percentage">{score.total_score}%</div>
                    <div className="completeness-label">{getScoreLabel(score.total_score)}</div>
                </div>
            </div>

            <div className="completeness-breakdown">
                <div className="breakdown-item">
                    <div className="breakdown-label">
                        <span className="breakdown-icon">📋</span>
                        {t('basicInfo') || 'Basic Info'}
                    </div>
                    <div className="breakdown-bar">
                        <div
                            className="breakdown-fill"
                            style={{ width: `${(score.basic_info_score / 25) * 100}%` }}
                        ></div>
                    </div>
                    <div className="breakdown-score">{score.basic_info_score}/25</div>
                </div>

                <div className="breakdown-item">
                    <div className="breakdown-label">
                        <span className="breakdown-icon">🔐</span>
                        {t('kycVerification') || 'KYC Verification'}
                    </div>
                    <div className="breakdown-bar">
                        <div
                            className="breakdown-fill"
                            style={{ width: `${(score.kyc_score / 25) * 100}%` }}
                        ></div>
                    </div>
                    <div className="breakdown-score">{score.kyc_score}/25</div>
                </div>

                <div className="breakdown-item">
                    <div className="breakdown-label">
                        <span className="breakdown-icon">📱</span>
                        {t('socialAccounts') || 'Social Accounts'}
                    </div>
                    <div className="breakdown-bar">
                        <div
                            className="breakdown-fill"
                            style={{ width: `${(score.social_accounts_score / 25) * 100}%` }}
                        ></div>
                    </div>
                    <div className="breakdown-score">{score.social_accounts_score}/25</div>
                </div>

                <div className="breakdown-item">
                    <div className="breakdown-label">
                        <span className="breakdown-icon">⭐</span>
                        {t('profileDetails') || 'Profile Details'}
                    </div>
                    <div className="breakdown-bar">
                        <div
                            className="breakdown-fill"
                            style={{ width: `${(score.profile_details_score / 25) * 100}%` }}
                        ></div>
                    </div>
                    <div className="breakdown-score">{score.profile_details_score}/25</div>
                </div>
            </div>

            {score.missing_fields.length > 0 && (
                <div className="completeness-missing">
                    <h4>{t('missingFields') || 'Missing Fields'}</h4>
                    <ul className="missing-list">
                        {score.missing_fields.map((field, index) => (
                            <li key={index}>• {field}</li>
                        ))}
                    </ul>
                </div>
            )}

            {score.recommendations.length > 0 && (
                <div className="completeness-recommendations">
                    <h4>💡 {t('recommendations') || 'Recommendations'}</h4>
                    <ul className="recommendations-list">
                        {score.recommendations.map((rec, index) => (
                            <li key={index}>{rec}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default ProfileCompleteness;
