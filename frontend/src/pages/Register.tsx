import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../store/authStore';
import { UserRole } from '../types';
import toast from 'react-hot-toast';
import './Register.css';

const Register: React.FC = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { register, isLoading } = useAuthStore();
    const [searchParams] = useSearchParams();

    useEffect(() => {
        document.title = 'Join Pleiadess - Start Your Journey';
        const meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute('content', 'Create your Pleiadess account. Join as a creator to monetize your influence, or as a brand to grow your reach.');

        // Check for OAuth error messages
        const error = searchParams.get('error');
        const message = searchParams.get('message');

        if (error && message) {
            toast.error(message, { duration: 6000 });
            // Clean up URL
            navigate('/register', { replace: true });
        }
    }, [searchParams, navigate]);

    const [step, setStep] = useState(1);
    const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '',
        confirm_password: '',
        phone: '',
    });

    const [errors, setErrors] = useState<any>({});

    const handleRoleSelect = (role: UserRole) => {
        setSelectedRole(role);
        setStep(2);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (errors[name]) {
            setErrors({ ...errors, [name]: '' });
        }
    };

    const validate = () => {
        const newErrors: any = {};
        if (!formData.full_name.trim()) newErrors.full_name = 'Full name is required';
        if (!formData.email) {
            newErrors.email = t('emailRequired');
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = t('invalidEmail');
        }
        if (!formData.password) {
            newErrors.password = t('passwordRequired');
        } else if (formData.password.length < 8) {
            newErrors.password = t('passwordMinLength');
        } else if (!/\d/.test(formData.password)) {
            newErrors.password = 'Password must contain at least one digit';
        } else if (!/[A-Z]/.test(formData.password)) {
            newErrors.password = 'Password must contain at least one uppercase letter';
        } else if (!/[a-z]/.test(formData.password)) {
            newErrors.password = 'Password must contain at least one lowercase letter';
        }
        if (formData.password !== formData.confirm_password) {
            newErrors.confirm_password = 'Passwords do not match';
        }
        return newErrors;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const newErrors = validate();
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        if (!selectedRole) return;

        try {
            await register({
                email: formData.email,
                password: formData.password,
                full_name: formData.full_name,
                phone: formData.phone || undefined,
                role: selectedRole,
                preferred_language: 'en',
            });
            // Small delay to ensure state is updated before navigation
            setTimeout(() => {
                navigate('/dashboard');
            }, 100);
        } catch (error) {
            console.error('Registration error:', error);
        }
    };

    const handleSocialSignup = async (provider: 'google' | 'facebook' | 'twitter' | 'linkedin') => {
        if (!selectedRole) {
            alert('Please select your role first (Creator or Brand)');
            return;
        }

        try {
            // Redirect to backend OAuth endpoint
            const API_URL = 'http://localhost:8000';
            window.location.href = `${API_URL}/api/v1/auth/oauth/${provider}?role=${selectedRole}`;
        } catch (error) {
            console.error(`${provider} signup error:`, error);
        }
    };

    return (
        <div className="reg-v2-page">
            <div className="reg-v2-bg">
                <div className="v2-blob v2-blob-1"></div>
                <div className="v2-blob v2-blob-2"></div>
            </div>

            <div className="reg-v2-container">
                <header className="reg-v2-header">
                    <Link to="/" className="v2-brand">
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '64px', width: 'auto', marginRight: '8px' }} />
                        <span className="v2-brand-text">Pleiadess</span>
                    </Link>
                    <div className="v2-steps">
                        <span className={`v2-step ${step === 1 ? 'active' : 'done'}`}>1</span>
                        <div className="v2-step-line"></div>
                        <span className={`v2-step ${step === 2 ? 'active' : ''}`}>2</span>
                    </div>
                </header>

                <main className="reg-v2-main animate-fade-in">
                    {step === 1 ? (
                        <div className="role-v2-selection">
                            <div className="section-head-v2 center">
                                <h2>Join the <span className="gradient-text-social">Movement</span></h2>
                                <p>How do you want to use Pleiadess?</p>
                            </div>

                            <div className="role-v2-grid">
                                <div className="role-v2-card glass" onClick={() => handleRoleSelect(UserRole.INFLUENCER)}>
                                    <div className="role-v2-img">
                                        <img src="/creator.png" alt="Creator" />
                                        <div className="role-v2-overlay"></div>
                                    </div>
                                    <div className="role-v2-content">
                                        <h3>I'm a <span className="v2-pink">Creator</span></h3>
                                        <p>I want to collaborate with brands and monetize my audience.</p>
                                        <button className="v2-btn-role">Choose Creator</button>
                                    </div>
                                </div>

                                <div className="role-v2-card glass" onClick={() => handleRoleSelect(UserRole.ADVERTISER)}>
                                    <div className="role-v2-img">
                                        <img src="/brand.png" alt="Brand" />
                                        <div className="role-v2-overlay"></div>
                                    </div>
                                    <div className="role-v2-content">
                                        <h3>I'm a <span className="v2-blue">Brand</span></h3>
                                        <p>I want to find the perfect creators for my campaigns.</p>
                                        <button className="v2-btn-role">Choose Brand</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="reg-v2-form-card glass">
                            <div className="v2-card-head">
                                <button className="v2-back-btn" onClick={() => setStep(1)}>← Back</button>
                                <h2>Create <span className="v2-highlight">Account</span></h2>
                                <p>Join as {selectedRole === UserRole.INFLUENCER ? 'a Creator' : 'a Brand'}</p>
                            </div>

                            <form onSubmit={handleSubmit} className="v2-form">
                                <div className="v2-input-group">
                                    <label htmlFor="full_name">{t('fullName')}</label>
                                    <input
                                        type="text"
                                        id="full_name"
                                        name="full_name"
                                        value={formData.full_name}
                                        onChange={handleChange}
                                        className={errors.full_name ? 'v2-error' : ''}
                                        placeholder="Enter your name"
                                        disabled={isLoading}
                                    />
                                    {errors.full_name && <span className="v2-error-msg">{errors.full_name}</span>}
                                </div>

                                <div className="v2-form-row">
                                    <div className="v2-input-group">
                                        <label htmlFor="email">{t('email')}</label>
                                        <input
                                            type="email"
                                            id="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className={errors.email ? 'v2-error' : ''}
                                            placeholder="you@email.com"
                                            disabled={isLoading}
                                        />
                                        {errors.email && <span className="v2-error-msg">{errors.email}</span>}
                                    </div>
                                    <div className="v2-input-group">
                                        <label htmlFor="phone">{t('phone')}</label>
                                        <input
                                            type="tel"
                                            id="phone"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            placeholder="+1..."
                                            disabled={isLoading}
                                        />
                                    </div>
                                </div>

                                <div className="v2-form-row">
                                    <div className="v2-input-group">
                                        <label htmlFor="password">{t('password')}</label>
                                        <input
                                            type="password"
                                            id="password"
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            className={errors.password ? 'v2-error' : ''}
                                            placeholder="••••••••"
                                            disabled={isLoading}
                                        />
                                        {errors.password && <span className="v2-error-msg">{errors.password}</span>}
                                    </div>
                                    <div className="v2-input-group">
                                        <label htmlFor="confirm_password">Confirm</label>
                                        <input
                                            type="password"
                                            id="confirm_password"
                                            name="confirm_password"
                                            value={formData.confirm_password}
                                            onChange={handleChange}
                                            className={errors.confirm_password ? 'v2-error' : ''}
                                            placeholder="••••••••"
                                            disabled={isLoading}
                                        />
                                        {errors.confirm_password && <span className="v2-error-msg">{errors.confirm_password}</span>}
                                    </div>
                                </div>

                                <button type="submit" className="v2-btn-primary" disabled={isLoading}>
                                    {isLoading ? <div className="v2-spinner"></div> : 'Create Account'}
                                </button>
                            </form>

                            <div className="v2-divider">
                                <span>OR</span>
                            </div>

                            <div className="v2-social-buttons">
                                <button
                                    className="v2-social-btn v2-social-google"
                                    onClick={() => handleSocialSignup('google')}
                                    type="button"
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20">
                                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                                    </svg>
                                    Continue with Google
                                </button>

                                <button
                                    className="v2-social-btn v2-social-facebook"
                                    onClick={() => handleSocialSignup('facebook')}
                                    type="button"
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="#1877F2">
                                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                    </svg>
                                    Continue with Facebook
                                </button>

                                <button
                                    className="v2-social-btn v2-social-twitter"
                                    onClick={() => handleSocialSignup('twitter')}
                                    type="button"
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="#1DA1F2">
                                        <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
                                    </svg>
                                    Continue with Twitter
                                </button>

                                <button
                                    className="v2-social-btn v2-social-linkedin"
                                    onClick={() => handleSocialSignup('linkedin')}
                                    type="button"
                                >
                                    <svg viewBox="0 0 24 24" width="20" height="20" fill="#0A66C2">
                                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                                    </svg>
                                    Continue with LinkedIn
                                </button>
                            </div>

                            <div className="v2-card-footer">
                                <p>Already have an account? <Link to="/login">Sign In</Link></p>
                            </div>
                        </div>
                    )}
                </main>

                <footer className="reg-v2-footer">
                    <p>© 2025 Pleiadess. Ready to create?</p>
                </footer>
            </div>
        </div>
    );
};

export default Register;
