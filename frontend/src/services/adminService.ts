import api from './api';

// ==================== Types ====================

export interface PlatformStats {
    total_users: number;
    active_users: number;
    influencers: number;
    advertisers: number;
    pending_kyc: number;
    verified_users: number;
    total_campaigns: number;
    active_campaigns: number;
    total_transactions: number;
    platform_revenue: number;
}

export interface AdminKYCDocument {
    id: number;
    user_id: number;
    user_email: string;
    user_name: string;
    document_type: string;
    document_number?: string;
    file_url: string;
    file_name?: string;
    status: 'pending' | 'under_review' | 'verified' | 'rejected';
    rejection_reason?: string;
    created_at: string;
    verified_at?: string;
    verified_by?: number;
}

export interface AdminUser {
    id: number;
    email: string;
    full_name: string;
    role: 'influencer' | 'advertiser' | 'admin';
    is_active: boolean;
    is_verified: boolean;
    created_at: string;
    last_login?: string;
}

export interface ContentModeration {
    id: number;
    content_type: string;
    content_url: string;
    user_id: number;
    user_name: string;
    status: 'pending' | 'approved' | 'rejected';
    flagged_reason?: string;
    created_at: string;
}

export interface Dispute {
    id: number;
    ticket_id: string;
    reporter_id: number;
    reporter_name: string;
    reported_id: number;
    reported_name: string;
    campaign_id?: number;
    category: string;
    description: string;
    status: 'open' | 'investigating' | 'resolved' | 'closed';
    priority: 'low' | 'medium' | 'high' | 'critical';
    created_at: string;
    resolved_at?: string;
}

// ==================== Admin Service ====================

export const adminService = {
    // Platform Statistics
    async getStats(): Promise<PlatformStats> {
        try {
            const response = await api.get('/admin/stats');
            return response.data;
        } catch {
            // Return mock data if API fails
            return {
                total_users: 1250,
                active_users: 980,
                influencers: 750,
                advertisers: 480,
                pending_kyc: 23,
                verified_users: 820,
                total_campaigns: 156,
                active_campaigns: 42,
                total_transactions: 890,
                platform_revenue: 245000,
            };
        }
    },

    // KYC Documents
    async getKYCDocuments(status?: string, skip = 0, limit = 50): Promise<AdminKYCDocument[]> {
        try {
            const params = new URLSearchParams();
            if (status) params.append('status_filter', status);
            params.append('skip', skip.toString());
            params.append('limit', limit.toString());

            const response = await api.get(`/admin/kyc?${params.toString()}`);
            return response.data;
        } catch {
            // Return mock data if API fails
            return generateMockKYCDocuments();
        }
    },

    async getPendingKYCCount(): Promise<number> {
        try {
            const response = await api.get('/admin/kyc/pending-count');
            return response.data.count;
        } catch {
            return 23;
        }
    },

    async verifyDocument(documentId: number): Promise<void> {
        await api.post(`/admin/kyc/${documentId}/verify`);
    },

    async rejectDocument(documentId: number, reason: string): Promise<void> {
        await api.post(`/admin/kyc/${documentId}/reject?rejection_reason=${encodeURIComponent(reason)}`);
    },

    async markUnderReview(documentId: number): Promise<void> {
        await api.post(`/admin/kyc/${documentId}/review`);
    },

    // User Management
    async getUsers(role?: string, isActive?: boolean, skip = 0, limit = 50): Promise<AdminUser[]> {
        try {
            const params = new URLSearchParams();
            if (role) params.append('role', role);
            if (isActive !== undefined) params.append('is_active', isActive.toString());
            params.append('skip', skip.toString());
            params.append('limit', limit.toString());

            const response = await api.get(`/admin/users?${params.toString()}`);
            return response.data;
        } catch {
            // Return mock data if API fails
            return generateMockUsers();
        }
    },

    async activateUser(userId: number): Promise<void> {
        await api.post(`/admin/users/${userId}/activate`);
    },

    async deactivateUser(userId: number): Promise<void> {
        await api.post(`/admin/users/${userId}/deactivate`);
    },

    // Content Moderation (mock for now)
    async getModerationQueue(): Promise<ContentModeration[]> {
        // TODO: Implement actual API when backend is ready
        return generateMockModerationQueue();
    },

    async approveContent(contentId: number): Promise<void> {
        console.log('Approving content:', contentId);
        // await api.post(`/admin/moderation/${contentId}/approve`);
    },

    async rejectContent(contentId: number, reason: string): Promise<void> {
        console.log('Rejecting content:', contentId, reason);
        // await api.post(`/admin/moderation/${contentId}/reject`, { reason });
    },

    // Disputes
    async getDisputes(status?: string): Promise<Dispute[]> {
        try {
            const params = status ? `?status=${status}` : '';
            const response = await api.get(`/admin/disputes${params}`);
            return response.data;
        } catch {
            return generateMockDisputes();
        }
    },

    async updateDisputeStatus(disputeId: number, status: string, resolution?: string): Promise<void> {
        console.log('Updating dispute:', disputeId, status, resolution);
        // await api.put(`/admin/disputes/${disputeId}`, { status, resolution });
    },
};

// ==================== Mock Data Generators ====================

function generateMockKYCDocuments(): AdminKYCDocument[] {
    return [
        {
            id: 1,
            user_id: 101,
            user_email: 'rahul.sharma@gmail.com',
            user_name: 'Rahul Sharma',
            document_type: 'aadhaar',
            document_number: 'XXXX-XXXX-1234',
            file_url: '/uploads/kyc/aadhaar_101.pdf',
            status: 'pending',
            created_at: new Date(Date.now() - 86400000).toISOString(),
        },
        {
            id: 2,
            user_id: 102,
            user_email: 'priya.patel@gmail.com',
            user_name: 'Priya Patel',
            document_type: 'pan',
            document_number: 'ABCDE1234F',
            file_url: '/uploads/kyc/pan_102.pdf',
            status: 'pending',
            created_at: new Date(Date.now() - 172800000).toISOString(),
        },
        {
            id: 3,
            user_id: 103,
            user_email: 'vikram.tech@company.com',
            user_name: 'Vikram Technologies',
            document_type: 'gst',
            document_number: '27XXXXX1234X1Z5',
            file_url: '/uploads/kyc/gst_103.pdf',
            status: 'under_review',
            created_at: new Date(Date.now() - 259200000).toISOString(),
        },
        {
            id: 4,
            user_id: 104,
            user_email: 'sneha.beauty@gmail.com',
            user_name: 'Sneha Beauty Hub',
            document_type: 'business_license',
            file_url: '/uploads/kyc/license_104.pdf',
            status: 'pending',
            created_at: new Date(Date.now() - 345600000).toISOString(),
        },
    ];
}

function generateMockUsers(): AdminUser[] {
    return [
        {
            id: 1,
            email: 'test@antigravity.com',
            full_name: 'Test Influencer',
            role: 'influencer',
            is_active: true,
            is_verified: true,
            created_at: '2024-01-15T10:00:00Z',
            last_login: new Date(Date.now() - 3600000).toISOString(),
        },
        {
            id: 2,
            email: 'brand@antigravity.com',
            full_name: 'Test Brand Manager',
            role: 'advertiser',
            is_active: true,
            is_verified: true,
            created_at: '2024-01-16T10:00:00Z',
            last_login: new Date(Date.now() - 7200000).toISOString(),
        },
        {
            id: 3,
            email: 'admin@antigravity.com',
            full_name: 'Antigravity Admin',
            role: 'admin',
            is_active: true,
            is_verified: true,
            created_at: '2024-01-01T10:00:00Z',
            last_login: new Date().toISOString(),
        },
        {
            id: 4,
            email: 'priya.influencer@gmail.com',
            full_name: 'Priya Fashion',
            role: 'influencer',
            is_active: true,
            is_verified: false,
            created_at: '2024-02-10T14:30:00Z',
        },
        {
            id: 5,
            email: 'startup.brand@company.com',
            full_name: 'Startup India',
            role: 'advertiser',
            is_active: false,
            is_verified: false,
            created_at: '2024-02-15T09:00:00Z',
        },
    ];
}

function generateMockModerationQueue(): ContentModeration[] {
    return [
        {
            id: 1,
            content_type: 'campaign_image',
            content_url: '/uploads/campaigns/img_001.jpg',
            user_id: 101,
            user_name: 'Rahul Sharma',
            status: 'pending',
            flagged_reason: 'Automated: Potential misleading content',
            created_at: new Date(Date.now() - 3600000).toISOString(),
        },
        {
            id: 2,
            content_type: 'profile_bio',
            content_url: '#',
            user_id: 102,
            user_name: 'Priya Patel',
            status: 'pending',
            flagged_reason: 'User report: Inappropriate language',
            created_at: new Date(Date.now() - 7200000).toISOString(),
        },
        {
            id: 3,
            content_type: 'campaign_video',
            content_url: '/uploads/campaigns/vid_003.mp4',
            user_id: 103,
            user_name: 'Vikram Tech',
            status: 'pending',
            flagged_reason: 'Automated: Potential copyright violation',
            created_at: new Date(Date.now() - 10800000).toISOString(),
        },
    ];
}

function generateMockDisputes(): Dispute[] {
    return [
        {
            id: 1,
            ticket_id: 'DSP-2024-001',
            reporter_id: 101,
            reporter_name: 'Rahul Sharma',
            reported_id: 201,
            reported_name: 'Tech Brand Co.',
            campaign_id: 50,
            category: 'Payment Dispute',
            description: 'Campaign completed but payment not received after 30 days.',
            status: 'open',
            priority: 'high',
            created_at: new Date(Date.now() - 86400000).toISOString(),
        },
        {
            id: 2,
            ticket_id: 'DSP-2024-002',
            reporter_id: 102,
            reporter_name: 'Fashion Brand Ltd.',
            reported_id: 102,
            reported_name: 'Priya Patel',
            campaign_id: 51,
            category: 'Content Quality',
            description: 'Influencer posted content that does not match approved brief.',
            status: 'investigating',
            priority: 'medium',
            created_at: new Date(Date.now() - 172800000).toISOString(),
        },
        {
            id: 3,
            ticket_id: 'DSP-2024-003',
            reporter_id: 103,
            reporter_name: 'Vikram Tech',
            reported_id: 203,
            reported_name: 'Beauty Influencer',
            category: 'Fake Engagement',
            description: 'Suspected use of bots to inflate engagement metrics.',
            status: 'open',
            priority: 'critical',
            created_at: new Date(Date.now() - 43200000).toISOString(),
        },
    ];
}

export default adminService;
