import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import FileUpload from '../components/FileUpload';
import {
    kycService,
    getDocumentTypeLabel,
    getKYCStatusLabel,
    getKYCStatusColor,
    DocumentType,
} from '../services/kycService';
import type { KYCDocument } from '../services/kycService';
import './KYCDocuments.css';

const KYCDocuments = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [documents, setDocuments] = useState<KYCDocument[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [selectedType, setSelectedType] = useState<DocumentType>(DocumentType.AADHAAR);
    const [documentNumber, setDocumentNumber] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    useEffect(() => {
        loadDocuments();
    }, []);

    const loadDocuments = async () => {
        try {
            setLoading(true);
            const docs = await kycService.getMyDocuments();
            // Defensive: ensure docs is an array even if API returns null/undefined
            setDocuments(Array.isArray(docs) ? docs : []);
        } catch (error: any) {
            // Don't show error for initial load - just show empty state
            console.log('Could not load documents:', error);
            setDocuments([]); // Show empty state instead of error
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            toast.error(t('pleaseSelectFile') || 'Please select a file');
            return;
        }

        try {
            setUploading(true);
            await kycService.uploadDocument(selectedFile, selectedType, documentNumber || undefined);
            toast.success(t('documentUploaded') || 'Document uploaded successfully! 🎉');

            // Reset form
            setSelectedFile(null);
            setDocumentNumber('');

            // Reload documents
            await loadDocuments();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || t('failedToUpload') || 'Failed to upload document');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (docId: number) => {
        if (!confirm(t('confirmDeleteDocument') || 'Are you sure you want to delete this document?')) {
            return;
        }

        try {
            await kycService.deleteDocument(docId);
            toast.success(t('documentDeleted') || 'Document deleted');
            await loadDocuments();
        } catch (error: any) {
            toast.error(error.response?.data?.detail || t('failedToDelete') || 'Failed to delete document');
        }
    };

    const getDocumentIcon = (type: DocumentType): string => {
        const icons: Record<DocumentType, string> = {
            [DocumentType.AADHAAR]: '🆔',
            [DocumentType.PAN]: '💳',
            [DocumentType.GST]: '📋',
            [DocumentType.BUSINESS_LICENSE]: '🏢',
            [DocumentType.PASSPORT]: '🛂',
            [DocumentType.DRIVING_LICENSE]: '🚗',
        };
        return icons[type];
    };

    if (loading) {
        return (
            <div className="kyc-container">
                <div className="kyc-loading">
                    <div className="spinner"></div>
                    <p>{t('loadingDocuments') || 'Loading documents...'}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="kyc-container">
            <div className="kyc-header">
                {/* Header with Logo */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.5rem',
                    paddingBottom: '1rem',
                    borderBottom: '1px solid var(--border-color)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
                        onClick={() => navigate('/')}>
                        <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                        <span className="gradient-text" style={{ fontWeight: '700', fontSize: '1.25rem' }}>Pleiadess</span>
                    </div>
                    <button className="btn-back" onClick={() => navigate(-1)}>
                        ← {t('back') || 'Back'}
                    </button>
                </div>
                <h1>🔐 {t('kycVerification') || 'KYC Verification'}</h1>
                <p className="kyc-subtitle">
                    {t('kycSubtitle') || 'Upload your documents for identity verification'}
                </p>
            </div>

            {/* Upload Section */}
            <div className="kyc-upload-section">
                <div className="upload-card">
                    <h2>{t('uploadNewDocument') || 'Upload New Document'}</h2>

                    <div className="form-group">
                        <label className="input-label">{t('documentType') || 'Document Type'}</label>
                        <select
                            className="select"
                            value={selectedType}
                            onChange={(e) => setSelectedType(e.target.value as DocumentType)}
                            disabled={uploading}
                        >
                            {Object.values(DocumentType).map((type) => (
                                <option key={type} value={type}>
                                    {getDocumentIcon(type)} {getDocumentTypeLabel(type)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="input-label">
                            {t('documentNumber') || 'Document Number'} <span className="optional">({t('optional') || 'Optional'})</span>
                        </label>
                        <input
                            type="text"
                            className="input"
                            placeholder={t('enterDocumentNumber') || 'Enter document number'}
                            value={documentNumber}
                            onChange={(e) => setDocumentNumber(e.target.value)}
                            disabled={uploading}
                        />
                    </div>

                    <FileUpload
                        onFileSelect={handleFileSelect}
                        acceptedTypes={['image/jpeg', 'image/png', 'application/pdf']}
                        maxSizeMB={5}
                        label={t('selectDocument') || 'Select Document'}
                        icon={getDocumentIcon(selectedType)}
                        disabled={uploading}
                    />

                    <button
                        className="btn btn-primary btn-lg"
                        onClick={handleUpload}
                        disabled={!selectedFile || uploading}
                        style={{ width: '100%' }}
                    >
                        {uploading ? (
                            <>
                                <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div>
                                {t('uploading') || 'Uploading...'}
                            </>
                        ) : (
                            <>📤 {t('uploadDocument') || 'Upload Document'}</>
                        )}
                    </button>
                </div>
            </div>

            {/* Documents List */}
            <div className="kyc-documents-section">
                <h2>{t('myDocuments') || 'My Documents'} ({documents.length})</h2>

                {documents.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">📄</div>
                        <p>{t('noDocuments') || 'No documents uploaded yet'}</p>
                        <p className="empty-hint">{t('uploadFirstDocument') || 'Upload your first document above'}</p>
                    </div>
                ) : (
                    <div className="documents-grid">
                        {documents.map((doc) => (
                            <div key={doc.id} className="document-card">
                                <div className="document-header">
                                    <div className="document-icon">{getDocumentIcon(doc.document_type)}</div>
                                    <div className="document-info">
                                        <h3>{getDocumentTypeLabel(doc.document_type)}</h3>
                                        {doc.document_number && (
                                            <p className="document-number">{doc.document_number}</p>
                                        )}
                                    </div>
                                    <span className={`badge badge-${getKYCStatusColor(doc.status)}`}>
                                        {getKYCStatusLabel(doc.status)}
                                    </span>
                                </div>

                                <div className="document-body">
                                    {doc.file_name && <p className="document-filename">📎 {doc.file_name}</p>}
                                    <p className="document-date">
                                        {t('uploaded') || 'Uploaded'}: {new Date(doc.created_at).toLocaleDateString()}
                                    </p>

                                    {doc.rejection_reason && (
                                        <div className="rejection-reason">
                                            <strong>❌ {t('rejectionReason') || 'Rejection Reason'}:</strong>
                                            <p>{doc.rejection_reason}</p>
                                        </div>
                                    )}
                                </div>

                                <div className="document-actions">
                                    <a
                                        href={`http://localhost:8000${doc.file_url}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-ghost btn-sm"
                                    >
                                        👁️ {t('view') || 'View'}
                                    </a>

                                    {(doc.status === 'pending' || doc.status === 'rejected') && (
                                        <button
                                            className="btn btn-ghost btn-sm"
                                            onClick={() => handleDelete(doc.id)}
                                            style={{ color: 'var(--error)' }}
                                        >
                                            🗑️ {t('delete') || 'Delete'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default KYCDocuments;
