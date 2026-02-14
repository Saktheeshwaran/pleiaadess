import { create } from 'zustand';
import type { User, LoginCredentials, RegisterData, AuthResponse } from '../types';
import apiClient from '../services/api';
import toast from 'react-hot-toast';

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;

    // Actions
    login: (credentials: LoginCredentials) => Promise<void>;
    register: (data: RegisterData) => Promise<void>;
    logout: () => void;
    loadUser: () => Promise<void>;
    updateUser: (data: Partial<User>) => void;
    setLanguage: (language: string) => Promise<void>;
}

// Helper to safely get user from localStorage
const getStoredUser = (): User | null => {
    try {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            return JSON.parse(storedUser);
        }
    } catch (error) {
        console.error('Failed to parse stored user:', error);
    }
    return null;
};

const storedToken = localStorage.getItem('access_token');
const storedUser = getStoredUser();

export const useAuthStore = create<AuthState>((set, get) => ({
    user: storedUser,
    token: storedToken,
    isAuthenticated: !!storedToken,
    isLoading: false,
    error: null,

    login: async (credentials: LoginCredentials) => {
        set({ isLoading: true, error: null });
        try {
            const response: AuthResponse = await apiClient.login(credentials);

            // Store token
            localStorage.setItem('access_token', response.access_token);
            localStorage.setItem('user', JSON.stringify(response.user));

            set({
                user: response.user,
                token: response.access_token,
                isAuthenticated: true,
                isLoading: false,
                error: null,
            });

            toast.success('Successfully logged in!');
        } catch (error: any) {
            const errorMessage = error.response?.data?.detail || 'Login failed';
            set({ isLoading: false, error: errorMessage });
            toast.error(errorMessage);
            throw error;
        }
    },

    register: async (data: RegisterData) => {
        set({ isLoading: true, error: null });
        try {
            const response: AuthResponse = await apiClient.register(data);

            // Store token
            localStorage.setItem('access_token', response.access_token);
            localStorage.setItem('user', JSON.stringify(response.user));

            set({
                user: response.user,
                token: response.access_token,
                isAuthenticated: true,
                isLoading: false,
                error: null,
            });

            toast.success('Registration successful! Welcome aboard!');
        } catch (error: any) {
            let errorMessage = 'Registration failed';

            // Handle different error formats safely
            const detail = error.response?.data?.detail;

            if (typeof detail === 'string') {
                errorMessage = detail;
            } else if (Array.isArray(detail)) {
                // Pydantic validation errors: Extract the first error message or join them
                errorMessage = detail.map((err: any) => err.msg).join(', ');
            } else if (typeof detail === 'object' && detail !== null) {
                // Unknown object format, stringify it safely
                try {
                    errorMessage = JSON.stringify(detail);
                } catch (e) {
                    errorMessage = 'Registration failed with unknown error';
                }
            }

            set({ isLoading: false, error: errorMessage });
            toast.error(errorMessage);
            throw error;
        }
    },

    logout: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        set({
            user: null,
            token: null,
            isAuthenticated: false,
            error: null,
        });
        toast.success('Successfully logged out');
    },

    loadUser: async () => {
        const token = localStorage.getItem('access_token');
        if (!token) {
            set({ isAuthenticated: false, user: null });
            return;
        }

        set({ isLoading: true });
        try {
            const user = await apiClient.getCurrentUser();
            // Update localStorage with fresh user data
            localStorage.setItem('user', JSON.stringify(user));
            set({
                user,
                isAuthenticated: true,
                isLoading: false,
                error: null,
            });
        } catch (error: any) {
            console.error('Failed to load user:', error);

            // Only clear token if it's explicitly invalid (401 Unauthorized)
            // Keep the token if it's a network error (backend down) or server error (500)
            if (error.response?.status === 401) {
                localStorage.removeItem('access_token');
                localStorage.removeItem('user');
                set({
                    user: null,
                    token: null,
                    isAuthenticated: false,
                    isLoading: false,
                });
            } else {
                // For other errors (like network connection), keep the user "authenticated" locally
                // but stop loading. This prevents auto-logout when backend is off.
                set({
                    isLoading: false,
                    // We keep user and token as is
                });
                // Optionally verify if we still have the user data in memory
                if (!get().user) {
                    const storedUser = getStoredUser();
                    if (storedUser) {
                        set({ user: storedUser });
                    }
                }
            }
        }
    },

    updateUser: (data: Partial<User>) => {
        const currentUser = get().user;
        if (currentUser) {
            const updatedUser = { ...currentUser, ...data };
            set({ user: updatedUser });
            localStorage.setItem('user', JSON.stringify(updatedUser));
        }
    },

    setLanguage: async (language: string) => {
        try {
            await apiClient.updateLanguage(language);
            get().updateUser({ preferred_language: language });
            toast.success('Language updated successfully');
        } catch (error: any) {
            toast.error('Failed to update language');
            throw error;
        }
    },
}));
