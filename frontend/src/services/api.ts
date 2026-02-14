import axios from 'axios';
import type { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse, LoginCredentials, RegisterData, User, UserUpdate } from '../types';


const API_URL = import.meta.env.VITE_API_URL;

class ApiClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: API_URL,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        this.client.interceptors.request.use(
            (config: InternalAxiosRequestConfig) => {
                const token = localStorage.getItem('access_token');
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            }
        );
    }

    async register(data: RegisterData): Promise<AuthResponse> {
        const res = await this.client.post('/auth/register', data);
        return res.data;
    }

    async login(credentials: LoginCredentials): Promise<AuthResponse> {
        const res = await this.client.post('/auth/login/json', credentials);
        return res.data;
    }

    async getCurrentUser(): Promise<User> {
        const res = await this.client.get('/auth/me');
        return res.data;
    }

    async updateLanguage(language: string): Promise<User> {
        const res = await this.client.post('/users/me/language', { language });
        return res.data;
    }

    async uploadProfileImage(file: File): Promise<{ url: string; success: boolean; message: string }> {
        const formData = new FormData();
        formData.append('file', file);

        const res = await this.client.post('/upload/profile-image', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return res.data;
    }

    async searchInfluencers(params: any): Promise<any[]> {
        const res = await this.client.get('/influencers/search', { params });
        return res.data;
    }

    // Generic HTTP methods to support other services
    async get(url: string, config?: any) {
        const res = await this.client.get(url, config);
        return res.data;
    }

    async post(url: string, data?: any, config?: any) {
        const res = await this.client.post(url, data, config);
        return res.data;
    }

    async put(url: string, data?: any, config?: any) {
        const res = await this.client.put(url, data, config);
        return res.data;
    }

    async delete(url: string, config?: any) {
        const res = await this.client.delete(url, config);
        return res.data;
    }
}

export const apiClient = new ApiClient();
export default apiClient;
