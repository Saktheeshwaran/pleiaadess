import api from './api';

// ==================== TypeScript Interfaces ====================

export enum DocumentType {
    AADHAAR = 'aadhaar',
    PAN = 'pan',
    GST = 'gst',
    BUSINESS_LICENSE = 'business_license',
    PASSPORT = 'passport',
    DRIVING_LICENSE = 'driving_license'
}

export enum KYCStatus {
    PENDING = 'pending',
    UNDER_REVIEW = 'under_review',
    VERIFIED = 'verified',
    REJECTED = 'rejected'
}

export enum SocialPlatform {
    instagram = 'instagram',
    youtube = 'youtube',
    tiktok = 'tiktok',
    twitter = 'twitter',
    facebook = 'facebook',
    linkedin = 'linkedin'
}

export interface KYCDocument {
    id: number;
    user_id: number;
    document_type: DocumentType;
    document_number?: string;
    file_url: string;
    file_name?: string;
    file_size?: number;
    status: KYCStatus;
    rejection_reason?: string;
    verified_at?: string;
    verified_by?: number;
    created_at: string;
    updated_at?: string;
}

export interface KYCStatusSummary {
    user_id: number;
    total_documents: number;
    pending: number;
    verified: number;
    rejected: number;
    under_review: number;
    is_fully_verified: boolean;
    documents: KYCDocument[];
}

export interface SocialAccount {
    id: number;
    user_id: number;
    platform: SocialPlatform;
    handle: string;
    profile_url?: string;
    profile_picture?: string;
    followers: number;
    engagement_rate: number;
    is_verified: boolean;
    is_linked: boolean;
    created_at: string;
    updated_at?: string;
    last_synced_at?: string;
}

export interface ProfileCompletenessScore {
    total_score: number;
    basic_info_score: number;
    kyc_score: number;
    social_accounts_score: number;
    profile_details_score: number;
    missing_fields: string[];
    recommendations: string[];
}

// ==================== KYC Document Services ====================

export const kycService = {
    /**
     * Upload a KYC document
     */
    async uploadDocument(
        file: File,
        documentType: DocumentType,
        documentNumber?: string
    ): Promise<KYCDocument> {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('document_type', documentType);
        if (documentNumber) {
            formData.append('document_number', documentNumber);
        }

        const response = await api.post('/kyc/documents/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response;
    },

    /**
     * Get all KYC documents for current user
     */
    async getMyDocuments(): Promise<KYCDocument[]> {
        const response = await api.get('/kyc/documents');
        return response;
    },

    /**
     * Get KYC verification status summary
     */
    async getVerificationStatus(): Promise<KYCStatusSummary> {
        const response = await api.get('/kyc/documents/status');
        return response;
    },

    /**
     * Delete a KYC document (only pending or rejected)
     */
    async deleteDocument(documentId: number): Promise<void> {
        await api.delete(`/kyc/documents/${documentId}`);
    },
};

// ==================== Social Account Services ====================

export const socialAccountService = {
    /**
     * Link a new social media account
     */
    async linkAccount(data: {
        platform: SocialPlatform;
        handle: string;
        profile_url?: string;
        followers?: number;
        engagement_rate?: number;
    }): Promise<SocialAccount> {
        const response = await api.post('/kyc/social-accounts', data);
        return response;
    },

    /**
     * Fetch social media profile data from a URL
     */
    async fetchProfile(url: string, platform?: string): Promise<any> {
        const response = await api.post('/social/fetch-profile', { url, platform });
        return response;
    },

    /**
     * Get all linked social accounts
     */
    async getMyAccounts(): Promise<SocialAccount[]> {
        const response = await api.get('/kyc/social-accounts');
        return response;
    },

    /**
     * Update a social account's information
     */
    async updateAccount(
        accountId: number,
        data: {
            handle?: string;
            profile_url?: string;
            followers?: number;
            engagement_rate?: number;
            is_verified?: boolean;
            is_linked?: boolean;
        }
    ): Promise<SocialAccount> {
        const response = await api.put(`/kyc/social-accounts/${accountId}`, data);
        return response;
    },

    /**
     * Unlink a social media account
     */
    async unlinkAccount(accountId: number): Promise<void> {
        await api.delete(`/kyc/social-accounts/${accountId}`);
    },

    /**
     * Refresh metrics for a social account (sync from platform)
     */
    async refreshMetrics(accountId: number): Promise<SocialAccount> {
        // This would typically call the platform's API
        // For now, it's just a placeholder for future implementation
        const response = await api.get(`/kyc/social-accounts/${accountId}`);
        return response;
    },
};

// ==================== Profile Completeness Service ====================

export const profileService = {
    /**
     * Get profile completeness score
     */
    async getCompletenessScore(): Promise<ProfileCompletenessScore> {
        const response = await api.get('/kyc/profile/completeness');
        return response;
    },
};

// ==================== Helper Functions ====================

/**
 * Get a human-readable label for document type
 */
export function getDocumentTypeLabel(type: DocumentType): string {
    const labels: Record<DocumentType, string> = {
        [DocumentType.AADHAAR]: 'Aadhaar Card',
        [DocumentType.PAN]: 'PAN Card',
        [DocumentType.GST]: 'GST Certificate',
        [DocumentType.BUSINESS_LICENSE]: 'Business License',
        [DocumentType.PASSPORT]: 'Passport',
        [DocumentType.DRIVING_LICENSE]: 'Driving License',
    };
    return labels[type];
}

/**
 * Get a human-readable label for KYC status
 */
export function getKYCStatusLabel(status: KYCStatus): string {
    const labels: Record<KYCStatus, string> = {
        [KYCStatus.PENDING]: 'Pending Review',
        [KYCStatus.UNDER_REVIEW]: 'Under Review',
        [KYCStatus.VERIFIED]: 'Verified',
        [KYCStatus.REJECTED]: 'Rejected',
    };
    return labels[status];
}

/**
 * Get color class for KYC status badge
 */
export function getKYCStatusColor(status: KYCStatus): string {
    const colors: Record<KYCStatus, string> = {
        [KYCStatus.PENDING]: 'warning',
        [KYCStatus.UNDER_REVIEW]: 'info',
        [KYCStatus.VERIFIED]: 'success',
        [KYCStatus.REJECTED]: 'error',
    };
    return colors[status];
}

/**
 * Get icon for social platform
 */
export function getSocialPlatformIcon(platform: SocialPlatform): string {
    const icons: Record<SocialPlatform, string> = {
        [SocialPlatform.INSTAGRAM]: '📷',
        [SocialPlatform.YOUTUBE]: '▶️',
        [SocialPlatform.TIKTOK]: '🎵',
        [SocialPlatform.TWITTER]: '🐦',
        [SocialPlatform.FACEBOOK]: '👥',
        [SocialPlatform.LINKEDIN]: '💼',
    };
    return icons[platform];
}

/**
 * Get color for social platform
 */
export function getSocialPlatformColor(platform: SocialPlatform): string {
    const colors: Record<SocialPlatform, string> = {
        [SocialPlatform.INSTAGRAM]: '#E4405F',
        [SocialPlatform.YOUTUBE]: '#FF0000',
        [SocialPlatform.TIKTOK]: '#000000',
        [SocialPlatform.TWITTER]: '#1DA1F2',
        [SocialPlatform.FACEBOOK]: '#1877F2',
        [SocialPlatform.LINKEDIN]: '#0A66C2',
    };
    return colors[platform];
}

/**
 * Format follower count for display
 */
export function formatFollowerCount(count: number): string {
    if (count >= 1000000) {
        return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 10000) {
        return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toLocaleString();
}

/**
 * Format engagement rate for display
 */
export function formatEngagementRate(rate: number): string {
    return `${rate.toFixed(2)}%`;
}

export default kycService;
