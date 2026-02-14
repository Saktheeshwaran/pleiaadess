"""
File storage service for handling file uploads
Supports both local storage and S3-compatible storage (AWS S3, MinIO)
"""
import os
import uuid
from typing import Optional
from datetime import datetime
from fastapi import UploadFile, HTTPException
import aiofiles
from pathlib import Path


class FileStorageService:
    """Service for handling file uploads and storage"""
    
    def __init__(self, storage_type: str = "local"):
        """
        Initialize file storage service
        
        Args:
            storage_type: "local" or "s3" (default: "local")
        """
        self.storage_type = storage_type
        
        if storage_type == "local":
            # Create uploads directory if it doesn't exist
            self.upload_dir = Path("uploads")
            self.upload_dir.mkdir(exist_ok=True)
            
            # Create subdirectories
            (self.upload_dir / "kyc").mkdir(exist_ok=True)
            (self.upload_dir / "profiles").mkdir(exist_ok=True)
            (self.upload_dir / "campaigns").mkdir(exist_ok=True)
            (self.upload_dir / "portfolios").mkdir(exist_ok=True)
        # TODO: Add S3 initialization for production
    
    async def upload_file(
        self,
        file: UploadFile,
        category: str = "general",
        user_id: Optional[int] = None,
        allowed_types: Optional[list[str]] = None
    ) -> tuple[str, str, int]:
        """
        Upload a file and return its URL, filename, and size
        
        Args:
            file: The file to upload
            category: Category of file (kyc, profiles, campaigns, portfolios)
            user_id: Optional user ID for organizing files
            allowed_types: List of allowed MIME types
            
        Returns:
            Tuple of (file_url, file_name, file_size)
        """
        # Validate file type
        if allowed_types and file.content_type not in allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"File type {file.content_type} not allowed. Allowed types: {', '.join(allowed_types)}"
            )
        
        # Validate file size (10MB max by default)
        max_size = 10 * 1024 * 1024  # 10MB
        file_size = 0
        
        # Generate unique filename
        file_extension = Path(file.filename).suffix
        unique_filename = f"{uuid.uuid4()}{file_extension}"
        
        if self.storage_type == "local":
            # Save to local directory
            file_path = self.upload_dir / category / unique_filename
            
            async with aiofiles.open(file_path, 'wb') as out_file:
                while content := await file.read(1024):  # Read in chunks
                    file_size += len(content)
                    if file_size > max_size:
                        await out_file.close()
                        file_path.unlink()  # Delete the file
                        raise HTTPException(
                            status_code=413,
                            detail="File size exceeds maximum allowed size of 10MB"
                        )
                    await out_file.write(content)
            
            # Return relative URL
            file_url = f"/uploads/{category}/{unique_filename}"
            return file_url, file.filename, file_size
        
        # TODO: Implement S3 upload for production
        raise HTTPException(status_code=500, detail="S3 storage not yet implemented")
    
    async def delete_file(self, file_url: str) -> bool:
        """
        Delete a file from storage
        
        Args:
            file_url: The URL/path of the file to delete
            
        Returns:
            True if deleted, False if file doesn't exist
        """
        if self.storage_type == "local":
            # Remove leading slash and convert to Path
            file_path = Path(file_url.lstrip('/'))
            
            if file_path.exists():
                file_path.unlink()
                return True
            return False
        
        # TODO: Implement S3 deletion
        return False
    
    def get_file_path(self, file_url: str) -> Path:
        """Get the full filesystem path for a file URL"""
        if self.storage_type == "local":
            return Path(file_url.lstrip('/'))
        raise NotImplementedError("S3 path retrieval not implemented")


# Allowed file types for different categories
ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/jpg", "image/webp"]
ALLOWED_DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/jpg"]
ALLOWED_VIDEO_TYPES = ["video/mp4", "video/mpeg", "video/quicktime", "video/webm"]

# File size limits (in bytes)
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5MB
MAX_DOCUMENT_SIZE = 10 * 1024 * 1024  # 10MB
MAX_VIDEO_SIZE = 100 * 1024 * 1024  # 100MB


# Global instance
file_storage = FileStorageService(storage_type="local")
