import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import './ForgotPassword.css';

const ForgotPassword: React.FC = () => {
    const { t } = useTranslation();
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        document.title = 'Forgot Password | Pleiadess - Creator Connect';
        const meta = document.querySelector('meta[name="description"]');
        if (meta) meta.setAttribute('content', 'Reset your Pleiadess password. Enter your email to receive password reset instructions.');
    }, []);

    const validateEmail = (email: string) => {
        return /\S+@\S+\.\S+/.test(email);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!email) {
            setError(t('emailRequired'));
            return;
        }

        if (!validateEmail(email)) {
            setError(t('invalidEmail'));
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            // Simulate API call - replace with actual password reset API
            await new Promise(resolve => setTimeout(resolve, 1500));

            // In a real implementation, this would call the backend API:
            // await api.post('/auth/forgot-password', { email });

            setIsSubmitted(true);
            toast.success('Password reset link sent!');
        } catch (err) {
            console.error('Password reset error:', err);
            toast.error('Failed to send reset link. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setEmail(e.target.value);
        if (error) setError('');
    };

    const handleResend = () => {
        setIsSubmitted(false);
        setEmail('');
    };

    return (
        <div className="forgot-password-page">
            <div className="forgot-password-bg">
                <div className="fp-blob fp-blob-1"></div>
                <div className="fp-blob fp-blob-2"></div>
                <div className="fp-blob fp-blob-3"></div>
            </div>

            <div className="forgot-password-container">
                <header className="forgot-password-header">
                    <Link to="/" className="fp-brand">
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                        <span className="fp-brand-text gradient-text">Pleiadess</span>
                    </Link>
                </header>

                <main className="forgot-password-main animate-fade-in">
                    <div className="forgot-password-card glass">
                        {!isSubmitted ? (
                            <>
                                <div className="fp-card-head">
                                    <div className="fp-icon-wrapper">
                                        <svg className="fp-lock-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 15V17M6 21H18C19.1046 21 20 20.1046 20 19V13C20 11.8954 19.1046 11 18 11H6C4.89543 11 4 11.8954 4 13V19C4 20.1046 4.89543 21 6 21ZM16 11V7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7V11H16Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                    </div>
                                    <h2>Forgot <span className="fp-highlight">Password?</span></h2>
                                    <p>No worries! Enter your email address and we'll send you a link to reset your password.</p>
                                </div>

                                <form onSubmit={handleSubmit} className="fp-form">
                                    <div className="fp-input-group">
                                        <label htmlFor="email">{t('email')}</label>
                                        <div className="fp-input-wrapper">
                                            <span className="fp-input-icon">
                                                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M3 8L10.89 13.26C11.2187 13.4793 11.6049 13.5963 12 13.5963C12.3951 13.5963 12.7813 13.4793 13.11 13.26L21 8M5 19H19C20.1046 19 21 18.1046 21 17V7C21 5.89543 20.1046 5 19 5H5C3.89543 5 3 5.89543 3 7V17C3 18.1046 3.89543 19 5 19Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            </span>
                                            <input
                                                type="email"
                                                id="email"
                                                name="email"
                                                value={email}
                                                onChange={handleEmailChange}
                                                className={error ? 'fp-error' : ''}
                                                placeholder="name@example.com"
                                                disabled={isLoading}
                                                autoComplete="email"
                                            />
                                        </div>
                                        {error && <span className="fp-error-msg">{error}</span>}
                                    </div>

                                    <button type="submit" className="fp-btn-primary" disabled={isLoading}>
                                        {isLoading ? (
                                            <div className="fp-spinner"></div>
                                        ) : (
                                            <>
                                                <span>Send Reset Link</span>
                                                <svg className="fp-arrow-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                </svg>
                                            </>
                                        )}
                                    </button>
                                </form>

                                <div className="fp-card-footer">
                                    <Link to="/login" className="fp-back-link">
                                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        </svg>
                                        <span>Back to Login</span>
                                    </Link>
                                </div>
                            </>
                        ) : (
                            <div className="fp-success-state">
                                <div className="fp-success-icon-wrapper">
                                    <svg className="fp-success-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" strokeWidth="2" />
                                        <path d="M8 12L11 15L16 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>
                                <h2>Check Your <span className="fp-highlight">Email!</span></h2>
                                <p className="fp-success-text">
                                    We've sent a password reset link to <strong>{email}</strong>.
                                    Please check your inbox and follow the instructions to reset your password.
                                </p>
                                <div className="fp-success-tips">
                                    <p>💡 Didn't receive the email?</p>
                                    <ul>
                                        <li>Check your spam or junk folder</li>
                                        <li>Make sure the email address is correct</li>
                                        <li>Wait a few minutes for delivery</li>
                                    </ul>
                                </div>
                                <div className="fp-success-actions">
                                    <button onClick={handleResend} className="fp-btn-secondary">
                                        Try Another Email
                                    </button>
                                    <Link to="/login" className="fp-btn-primary">
                                        Back to Login
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                </main>

                <footer className="forgot-password-footer">
                    <p>© 2025 Pleiadess. Empowering Creators.</p>
                </footer>
            </div>
        </div>
    );
};

export default ForgotPassword;
