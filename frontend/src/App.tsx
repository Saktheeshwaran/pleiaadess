import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';
import { ThemeProvider } from './store/ThemeContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TwoFactorAuth from './pages/TwoFactorAuth';
import KYCDocuments from './pages/KYCDocuments';
import SocialAccounts from './pages/SocialAccounts';
import InfluencerSearch from './pages/InfluencerSearch';
import Explore from './pages/Explore';
import BrowseCampaigns from './pages/BrowseCampaigns';
import CreateCampaign from './pages/CreateCampaign';
import Analytics from './pages/Analytics';
import InfluencerProfileWizard from './pages/InfluencerProfileWizard';
import InfluencerProfile from './pages/InfluencerProfile';
import SmartMatch from './pages/SmartMatch';
import ForgotPassword from './pages/ForgotPassword';
import AdminDashboard from './pages/AdminDashboard';
import CampaignInvitations from './pages/CampaignInvitations';
import CampaignDetail from './pages/CampaignDetail';
import MyCampaigns from './pages/MyCampaigns';
import Earnings from './pages/Earnings';
import OAuthCallback from './pages/OAuthCallback';
import './i18n'; // Initialize i18n

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { isAuthenticated } = useAuthStore();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};

// Public Route Component (redirect to dashboard if already logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { isAuthenticated } = useAuthStore();

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return <>{children}</>;
};

function App() {
    const { loadUser, isAuthenticated } = useAuthStore();

    useEffect(() => {
        // Load user on app startup if token exists
        if (isAuthenticated) {
            loadUser();
        }
    }, []);

    return (
        <ThemeProvider>
            <BrowserRouter>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            background: 'var(--surface)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--border-color)',
                            boxShadow: 'var(--shadow-lg)',
                        },
                        success: {
                            iconTheme: {
                                primary: 'var(--success)',
                                secondary: 'white',
                            },
                        },
                        error: {
                            iconTheme: {
                                primary: 'var(--error)',
                                secondary: 'white',
                            },
                        },
                    }}
                />

                <Routes>
                    <Route path="/" element={<Landing />} />
                    {/* Public profile route - no auth required */}
                    <Route path="/influencer/:id" element={<InfluencerProfile />} />
                    <Route
                        path="/login"
                        element={
                            <PublicRoute>
                                <Login />
                            </PublicRoute>
                        }
                    />
                    <Route
                        path="/register"
                        element={
                            <PublicRoute>
                                <Register />
                            </PublicRoute>
                        }
                    />
                    <Route
                        path="/forgot-password"
                        element={
                            <PublicRoute>
                                <ForgotPassword />
                            </PublicRoute>
                        }
                    />
                    <Route path="/auth/callback" element={<OAuthCallback />} />
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/2fa-setup"
                        element={
                            <ProtectedRoute>
                                <TwoFactorAuth />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/kyc-documents"
                        element={
                            <ProtectedRoute>
                                <KYCDocuments />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/social-accounts"
                        element={
                            <ProtectedRoute>
                                <SocialAccounts />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/influencer-search"
                        element={
                            <ProtectedRoute>
                                <InfluencerSearch />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/explore"
                        element={
                            <ProtectedRoute>
                                <Explore />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/browse-campaigns"
                        element={
                            <ProtectedRoute>
                                <BrowseCampaigns />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/smart-match"
                        element={
                            <ProtectedRoute>
                                <SmartMatch />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/create-campaign"
                        element={
                            <ProtectedRoute>
                                <CreateCampaign />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/analytics"
                        element={
                            <ProtectedRoute>
                                <Analytics />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/profile-wizard"
                        element={
                            <ProtectedRoute>
                                <InfluencerProfileWizard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute>
                                <AdminDashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/campaign-invitations"
                        element={
                            <ProtectedRoute>
                                <CampaignInvitations />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/campaign/:id"
                        element={
                            <ProtectedRoute>
                                <CampaignDetail />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/my-campaigns"
                        element={
                            <ProtectedRoute>
                                <MyCampaigns />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/earnings"
                        element={
                            <ProtectedRoute>
                                <Earnings />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </ThemeProvider>
    );
}

export default App;
