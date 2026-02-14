import { useState, useRef, DragEvent, ChangeEvent } from 'react';
import './FileUpload.css';

interface FileUploadProps {
    onFileSelect: (file: File) => void;
    acceptedTypes?: string[];
    maxSizeMB?: number;
    label?: string;
    icon?: string;
    disabled?: boolean;
}

const FileUpload = ({
    onFileSelect,
    acceptedTypes = ['image/jpeg', 'image/png', 'application/pdf'],
    maxSizeMB = 10,
    label = 'Upload Document',
    icon = '📄',
    disabled = false,
}: FileUploadProps) => {
    const [isDragging, setIsDragging] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [error, setError] = useState<string>('');
    const [preview, setPreview] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const validateFile = (file: File): string | null => {
        // Check file type
        if (!acceptedTypes.includes(file.type)) {
            return `File type not supported. Accepted: ${acceptedTypes.join(', ')}`;
        }

        // Check file size
        const maxSizeBytes = maxSizeMB * 1024 * 1024;
        if (file.size > maxSizeBytes) {
            return `File size exceeds ${maxSizeMB}MB limit`;
        }

        return null;
    };

    const handleFile = (file: File) => {
        setError('');

        const validationError = validateFile(file);
        if (validationError) {
            setError(validationError);
            return;
        }

        setSelectedFile(file);
        onFileSelect(file);

        // Generate preview for images
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setPreview('');
        }
    };

    const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (!disabled) {
            setIsDragging(true);
        }
    };

    const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);

        if (disabled) return;

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            handleFile(files[0]);
        }
    };

    const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (files && files.length > 0) {
            handleFile(files[0]);
        }
    };

    const handleClick = () => {
        if (!disabled && fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleRemove = () => {
        setSelectedFile(null);
        setPreview('');
        setError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="file-upload-wrapper">
            <input
                ref={fileInputRef}
                type="file"
                accept={acceptedTypes.join(',')}
                onChange={handleFileInput}
                className="file-input-hidden"
                disabled={disabled}
            />

            {!selectedFile ? (
                <div
                    className={`file-upload-dropzone ${isDragging ? 'dragging' : ''} ${disabled ? 'disabled' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={handleClick}
                >
                    <div className="file-upload-icon">{icon}</div>
                    <div className="file-upload-label">{label}</div>
                    <div className="file-upload-hint">
                        {isDragging ? 'Drop file here' : 'Drag & drop or click to browse'}
                    </div>
                    <div className="file-upload-info">
                        Max size: {maxSizeMB}MB | Types: {acceptedTypes.map(t => t.split('/')[1]).join(', ')}
                    </div>
                </div>
            ) : (
                <div className="file-upload-preview">
                    {preview ? (
                        <img src={preview} alt="Preview" className="file-preview-image" />
                    ) : (
                        <div className="file-preview-icon">📄</div>
                    )}
                    <div className="file-preview-info">
                        <div className="file-preview-name">{selectedFile.name}</div>
                        <div className="file-preview-size">{formatFileSize(selectedFile.size)}</div>
                    </div>
                    <button
                        type="button"
                        className="file-preview-remove"
                        onClick={handleRemove}
                        disabled={disabled}
                    >
                        ✕
                    </button>
                </div>
            )}

            {error && (
                <div className="file-upload-error">
                    ⚠️ {error}
                </div>
            )}
        </div>
    );
};

export default FileUpload;
