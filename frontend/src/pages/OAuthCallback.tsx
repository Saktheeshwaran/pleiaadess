import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

const OAuthCallback: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    useEffect(() => {
        const handleCallback = async () => {
            const token = searchParams.get('token');
            const provider = searchParams.get('provider');
            const error = searchParams.get('error');
            const message = searchParams.get('message');

            if (error) {
                toast.error(message || 'OAuth authentication failed');
                navigate('/login');
                return;
            }

            if (token) {
                // Store the token
                localStorage.setItem('access_token', token);

                // Update auth state
                try {
                    // Fetch user data with the token
                    const response = await fetch('http://localhost:8000/api/v1/auth/me', {
                        headers: {
                            'Authorization': `Bearer ${token}`
                        }
                    });

                    if (response.ok) {
                        const user = await response.json();
                        localStorage.setItem('user', JSON.stringify(user));

                        // Update auth store
                        useAuthStore.setState({
                            user,
                            token,
                            isAuthenticated: true,
                            isLoading: false
                        });

                        toast.success(`Welcome! Signed in with ${provider}`);
                        navigate('/dashboard');
                    } else {
                        throw new Error('Failed to fetch user data');
                    }
                } catch (error) {
                    console.error('OAuth callback error:', error);
                    toast.error('Failed to complete authentication');
                    navigate('/login');
                }
            } else {
                toast.error('No authentication token received');
                navigate('/login');
            }
        };

        handleCallback();
    }, [searchParams, navigate]);

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            background: 'var(--bg-primary)'
        }}>
            <div style={{
                padding: '2rem',
                textAlign: 'center'
            }}>
                <div style={{
                    width: '50px',
                    height: '50px',
                    border: '4px solid var(--vibrant-purple)',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto 1rem'
                }}></div>
                <h2>Completing authentication...</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Please wait while we sign you in</p>
            </div>
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default OAuthCallback;
