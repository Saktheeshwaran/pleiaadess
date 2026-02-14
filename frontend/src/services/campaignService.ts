import api from './api';

// ==================== TypeScript Interfaces ====================

export enum CampaignStatus {
    DRAFT = 'draft',
    OPEN = 'open',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
    PAUSED = 'paused'
}

export enum InfluencerCampaignStatus {
    INVITED = 'invited',
    APPLIED = 'applied',
    ACCEPTED = 'accepted',
    REJECTED = 'rejected',
    ACTIVE = 'active',
    SUBMITTED = 'submitted',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled'
}

export enum PostingProofStatus {
    PENDING = 'pending',
    APPROVED = 'approved',
    REJECTED = 'rejected',
    NEEDS_REVISION = 'needs_revision'
}

export interface Campaign {
    id: number;
    advertiser_id: number;
    title: string;
    description: string;
    category?: string;
    requirements?: string;
    deliverables?: string;
    target_audience?: string;
    min_followers: number;
    max_followers?: number;
    preferred_platforms?: string;
    budget: number;
    price_per_influencer?: number;
    max_influencers: number;
    start_date?: string;
    end_date?: string;
    application_deadline?: string;
    status: CampaignStatus;
    is_public: boolean;
    auto_accept: boolean;
    created_at: string;
    updated_at?: string;
    published_at?: string;
    total_applicants?: number;
    accepted_count?: number;
}

export interface InfluencerCampaign {
    id: number;
    campaign_id: number;
    influencer_id: number;
    status: InfluencerCampaignStatus;
    application_message?: string;
    proposed_content?: string;
    agreed_price?: number;
    accepted_at?: string;
    rejected_at?: string;
    rejection_reason?: string;
    completed_at?: string;
    created_at: string;
    updated_at?: string;
    campaign_title?: string;
    influencer_email?: string;
}

export interface PostingProof {
    id: number;
    influencer_campaign_id: number;
    platform: string;
    post_url: string;
    screenshot_url?: string;
    caption?: string;
    posted_at?: string;
    status: PostingProofStatus;
    verified_at?: string;
    verified_by?: number;
    rejection_reason?: string;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    created_at: string;
    updated_at?: string;
}

export interface CampaignAnalytics {
    campaign_id: number;
    total_reach: number;
    total_impressions: number;
    total_engagement: number;
    total_likes: number;
    total_comments: number;
    total_shares: number;
    total_views: number;
    engagement_rate: number;
    ctr: number;
    roi: number;
    total_applicants: number;
    accepted_influencers: number;
    completed_influencers: number;
    last_updated: string;
}

export interface CampaignDashboardStats {
    total_campaigns: number;
    active_campaigns: number;
    completed_campaigns: number;
    total_spent: number;
    total_applicants: number;
    total_reach: number;
    avg_engagement_rate: number;
}

// ==================== Campaign Services ====================

export const campaignService = {
    /**
     * Create a new campaign
     */
    async createCampaign(data: Partial<Campaign>): Promise<Campaign> {
        const response = await api.post('/campaigns', data);
        return response;
    },

    /**
     * Get list of campaigns
     */
    async getCampaigns(filters?: {
        status?: CampaignStatus;
        category?: string;
        min_budget?: number;
        max_budget?: number;
        search?: string;
        page?: number;
        page_size?: number;
    }): Promise<{
        campaigns: Campaign[];
        total: number;
        page: number;
        page_size: number;
        has_more: boolean;
    }> {
        // api.get now returns AxiosResponse, so we access .data
        const response = await api.get('/campaigns', { params: filters });
        return response;
    },

    /**
     * Get campaign by ID
     */
    async getCampaign(id: number): Promise<Campaign> {
        const response = await api.get(`/campaigns/${id}`);
        return response;
    },

    /**
     * Update campaign
     */
    async updateCampaign(id: number, data: Partial<Campaign>): Promise<Campaign> {
        const response = await api.put(`/campaigns/${id}`, data);
        return response;
    },

    /**
     * Publish campaign (move from draft to open)
     */
    async publishCampaign(id: number): Promise<Campaign> {
        const response = await api.post(`/campaigns/${id}/publish`);
        return response.campaign;
    },

    /**
     * Delete campaign
     */
    async deleteCampaign(id: number): Promise<void> {
        await api.delete(`/campaigns/${id}`);
    },

    /**
     * Get campaign analytics
     */
    async getCampaignAnalytics(id: number): Promise<CampaignAnalytics> {
        const response = await api.get(`/campaigns/${id}/analytics`);
        return response;
    },

    /**
     * Get advertiser dashboard stats
     */
    async getDashboardStats(): Promise<CampaignDashboardStats> {
        const response = await api.get('/dashboard/stats');
        return response;
    },
};

// ==================== Influencer Participation Services ====================

export const influencerCampaignService = {
    /**
     * Apply to a campaign
     */
    async applyToCampaign(
        campaignId: number,
        data: {
            application_message: string;
            proposed_content?: string;
            proposed_price?: number;
        }
    ): Promise<InfluencerCampaign> {
        const response = await api.post(`/campaigns/${campaignId}/apply`, data);
        return response;
    },

    /**
     * Get my campaigns (influencer view)
     */
    async getMyCampaigns(statusFilter?: InfluencerCampaignStatus): Promise<InfluencerCampaign[]> {
        const response = await api.get('/my-campaigns', {
            params: statusFilter ? { status_filter: statusFilter } : {},
        });
        return response;
    },

    /**
     * Get campaign applicants (advertiser view)
     */
    async getCampaignApplicants(
        campaignId: number,
        statusFilter?: InfluencerCampaignStatus
    ): Promise<InfluencerCampaign[]> {
        const response = await api.get(`/campaigns/${campaignId}/applicants`, {
            params: statusFilter ? { status_filter: statusFilter } : {},
        });
        return response;
    },

    /**
     * Accept an influencer application
     */
    async acceptInfluencer(campaignId: number, influencerId: number): Promise<void> {
        await api.put(`/campaigns/${campaignId}/applicants/${influencerId}/accept`);
    },

    /**
     * Reject an influencer application
     */
    async rejectInfluencer(
        campaignId: number,
        influencerId: number,
        reason: string
    ): Promise<void> {
        await api.put(`/campaigns/${campaignId}/applicants/${influencerId}/reject`, null, {
            params: { rejection_reason: reason },
        });
    },
};

// ==================== Posting Proof Services ====================

export const postingProofService = {
    /**
     * Submit posting proof
     */
    async submitProof(
        campaignId: number,
        data: {
            platform: string;
            post_url: string;
            caption?: string;
            posted_at?: string;
            views?: number;
            likes?: number;
            comments?: number;
            shares?: number;
        },
        screenshot?: File
    ): Promise<PostingProof> {
        const formData = new FormData();
        Object.entries(data).forEach(([key, value]) => {
            if (value !== undefined) {
                formData.append(key, value.toString());
            }
        });
        if (screenshot) {
            formData.append('screenshot', screenshot);
        }

        const response = await api.post(`/campaigns/${campaignId}/proof`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response;
    },

    /**
     * Get campaign proofs
     */
    async getCampaignProofs(campaignId: number): Promise<PostingProof[]> {
        const response = await api.get(`/campaigns/${campaignId}/proofs`);
        return response;
    },

    /**
     * Verify posting proof
     */
    async verifyProof(proofId: number): Promise<void> {
        await api.put(`/proofs/${proofId}/verify`);
    },
};

// ==================== Helper Functions ====================

/**
 * Get campaign status label
 */
export function getCampaignStatusLabel(status: CampaignStatus): string {
    const labels: Record<CampaignStatus, string> = {
        [CampaignStatus.DRAFT]: 'Draft',
        [CampaignStatus.OPEN]: 'Open for Applications',
        [CampaignStatus.IN_PROGRESS]: 'In Progress',
        [CampaignStatus.COMPLETED]: 'Completed',
        [CampaignStatus.CANCELLED]: 'Cancelled',
        [CampaignStatus.PAUSED]: 'Paused',
    };
    return labels[status];
}

/**
 * Get campaign status color
 */
export function getCampaignStatusColor(status: CampaignStatus): string {
    const colors: Record<CampaignStatus, string> = {
        [CampaignStatus.DRAFT]: '#6b7280',
        [CampaignStatus.OPEN]: '#10b981',
        [CampaignStatus.IN_PROGRESS]: '#3b82f6',
        [CampaignStatus.COMPLETED]: '#8b5cf6',
        [CampaignStatus.CANCELLED]: '#ef4444',
        [CampaignStatus.PAUSED]: '#f59e0b',
    };
    return colors[status];
}

/**
 * Format budget/price
 */
export function formatPrice(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(amount);
}

/**
 * Format date
 */
export function formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

/**
 * Is campaign deadline passed
 */
export function isDeadlinePassed(deadline?: string): boolean {
    if (!deadline) return false;
    return new Date(deadline) < new Date();
}

// ==================== Payment Enums & Interfaces ====================

export enum PaymentStatus {
    PENDING = 'pending',
    ESCROW = 'escrow',
    RELEASED = 'released',
    REFUNDED = 'refunded',
    FAILED = 'failed',
}

export interface CampaignPayment {
    id: number;
    campaign_id: number;
    influencer_id: number;
    amount: number;
    platform_fee: number;
    influencer_payout: number;
    status: PaymentStatus;
    payment_method?: string;
    transaction_id?: string;
    escrow_at?: string;
    released_at?: string;
    created_at: string;
}

export interface PaymentBreakdown {
    totalBudget: number;
    platformFeePercent: number;
    platformFee: number;
    influencerPayout: number;
    perInfluencer?: number;
}

// Platform fee percentage (should match admin settings)
export const PLATFORM_FEE_PERCENT = 10;

// ==================== Invitation Service ====================

export const invitationService = {
    /**
     * Send campaign invitation to influencer
     */
    async sendInvitation(campaignId: number, influencerId: number, message?: string): Promise<InfluencerCampaign> {
        try {
            const response = await api.post(`/campaigns/${campaignId}/invite/${influencerId}`, { message });
            return response;
        } catch {
            // Mock response for development
            return {
                id: Date.now(),
                campaign_id: campaignId,
                influencer_id: influencerId,
                status: InfluencerCampaignStatus.INVITED,
                application_message: message,
                created_at: new Date().toISOString(),
            };
        }
    },

    /**
     * Get invitations received (for influencer)
     */
    async getMyInvitations(): Promise<InfluencerCampaign[]> {
        try {
            const response = await api.get('/campaigns/invitations/my');
            return response;
        } catch {
            // Mock data
            return [];
        }
    },

    /**
     * Accept campaign invitation
     */
    async acceptInvitation(campaignId: number): Promise<InfluencerCampaign> {
        try {
            const response = await api.post(`/campaigns/${campaignId}/accept`);
            return response;
        } catch {
            return {
                id: Date.now(),
                campaign_id: campaignId,
                influencer_id: 1,
                status: InfluencerCampaignStatus.ACCEPTED,
                created_at: new Date().toISOString(),
            };
        }
    },

    /**
     * Reject campaign invitation
     */
    async rejectInvitation(campaignId: number, reason?: string): Promise<InfluencerCampaign> {
        try {
            const response = await api.post(`/campaigns/${campaignId}/reject`, { reason });
            return response;
        } catch {
            return {
                id: Date.now(),
                campaign_id: campaignId,
                influencer_id: 1,
                status: InfluencerCampaignStatus.REJECTED,
                rejection_reason: reason,
                created_at: new Date().toISOString(),
            };
        }
    },

    /**
     * Generate shareable campaign link
     */
    generateCampaignLink(campaignId: number | string): string {
        return `${window.location.origin}/campaign/${campaignId}`;
    },
};

// ==================== Payment Service ====================

export const paymentService = {
    /**
     * Calculate payment breakdown
     */
    calculatePayment(budget: number, numInfluencers: number = 1): PaymentBreakdown {
        const platformFee = (budget * PLATFORM_FEE_PERCENT) / 100;
        const influencerPayout = budget - platformFee;
        const perInfluencer = numInfluencers > 0 ? influencerPayout / numInfluencers : influencerPayout;

        return {
            totalBudget: budget,
            platformFeePercent: PLATFORM_FEE_PERCENT,
            platformFee,
            influencerPayout,
            perInfluencer,
        };
    },

    /**
     * Initiate payment (brand pays, money goes to escrow)
     */
    async initiatePayment(campaignId: number, influencerId: number, amount: number): Promise<CampaignPayment> {
        try {
            const response = await api.post(`/payments/initiate`, {
                campaign_id: campaignId,
                influencer_id: influencerId,
                amount,
            });
            return response;
        } catch {
            // Mock escrow payment
            const breakdown = this.calculatePayment(amount);
            return {
                id: Date.now(),
                campaign_id: campaignId,
                influencer_id: influencerId,
                amount,
                platform_fee: breakdown.platformFee,
                influencer_payout: breakdown.influencerPayout,
                status: PaymentStatus.ESCROW,
                escrow_at: new Date().toISOString(),
                created_at: new Date().toISOString(),
            };
        }
    },

    /**
     * Release payment to influencer (after campaign completion)
     */
    async releasePayment(paymentId: number): Promise<CampaignPayment> {
        try {
            const response = await api.post(`/payments/${paymentId}/release`);
            return response;
        } catch {
            return {
                id: paymentId,
                campaign_id: 1,
                influencer_id: 1,
                amount: 50000,
                platform_fee: 5000,
                influencer_payout: 45000,
                status: PaymentStatus.RELEASED,
                released_at: new Date().toISOString(),
                created_at: new Date().toISOString(),
            };
        }
    },

    /**
     * Refund payment to brand
     */
    async refundPayment(paymentId: number, reason: string): Promise<CampaignPayment> {
        try {
            const response = await api.post(`/payments/${paymentId}/refund`, { reason });
            return response;
        } catch {
            return {
                id: paymentId,
                campaign_id: 1,
                influencer_id: 1,
                amount: 50000,
                platform_fee: 0,
                influencer_payout: 0,
                status: PaymentStatus.REFUNDED,
                created_at: new Date().toISOString(),
            };
        }
    },

    /**
     * Get payment status
     */
    async getPaymentStatus(paymentId: number): Promise<CampaignPayment> {
        const response = await api.get(`/payments/${paymentId}`);
        return response;
    },

    /**
     * Get payments for a campaign
     */
    async getCampaignPayments(campaignId: number): Promise<CampaignPayment[]> {
        try {
            const response = await api.get(`/campaigns/${campaignId}/payments`);
            return response;
        } catch {
            return [];
        }
    },

    /**
     * Get my earnings (for influencer)
     */
    async getMyEarnings(): Promise<{
        total: number;
        pending: number;
        completed: number;
        payments: CampaignPayment[];
    }> {
        try {
            const response = await api.get('/payments/my-earnings');
            return response;
        } catch {
            return {
                total: 125000,
                pending: 45000,
                completed: 80000,
                payments: [],
            };
        }
    },

    /**
     * Process payment via gateway (mock)
     */
    async processPaymentGateway(paymentDetails: {
        amount: number;
        paymentMethod: 'upi' | 'card' | 'netbanking';
        upiId?: string;
        cardNumber?: string;
    }): Promise<{ success: boolean; transactionId: string }> {
        // Simulate payment processing
        await new Promise(resolve => setTimeout(resolve, 2000));
        return {
            success: true,
            transactionId: `TXN${Date.now()}`,
        };
    },
};

export default campaignService;

