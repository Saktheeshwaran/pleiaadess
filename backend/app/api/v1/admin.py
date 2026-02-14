"""
Admin endpoints for KYC verification and user management
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.kyc import KYCDocument, KYCStatus
from app.schemas.kyc import KYCDocumentResponse, KYCDocumentUpdate

router = APIRouter()


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to require admin role"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return current_user


# ==================== KYC Document Review ====================

@router.get("/kyc/documents", response_model=List[KYCDocumentResponse])
async def get_all_kyc_documents(
    status_filter: Optional[KYCStatus] = Query(None, description="Filter by status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Get all KYC documents (admin only)
    
    Supports filtering by status and pagination
    """
    query = db.query(KYCDocument)
    
    if status_filter:
        query = query.filter(KYCDocument.status == status_filter)
    
    documents = query.order_by(KYCDocument.created_at.desc()).offset(skip).limit(limit).all()
    return documents


@router.get("/kyc/documents/pending/count")
async def get_pending_kyc_count(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get count of pending KYC documents"""
    count = db.query(KYCDocument).filter(KYCDocument.status == KYCStatus.PENDING).count()
    return {"pending_count": count}


@router.get("/kyc/documents/{document_id}", response_model=KYCDocumentResponse)
async def get_kyc_document(
    document_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get a specific KYC document by ID (admin only)"""
    document = db.query(KYCDocument).filter(KYCDocument.id == document_id).first()
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC document not found"
        )
    
    return document


@router.put("/kyc/documents/{document_id}/verify")
async def verify_kyc_document(
    document_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Verify/approve a KYC document
    
    Sets status to VERIFIED and records admin who verified it
    """
    document = db.query(KYCDocument).filter(KYCDocument.id == document_id).first()
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC document not found"
        )
    
    if document.status == KYCStatus.VERIFIED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document is already verified"
        )
    
    # Update document status
    document.status = KYCStatus.VERIFIED
    document.verified_by = admin.id
    document.verified_at = datetime.utcnow()
    document.rejection_reason = None  # Clear any previous rejection reason
    
    db.commit()
    db.refresh(document)
    
    return {
        "message": "KYC document verified successfully",
        "document_id": document.id,
        "verified_by": admin.email
    }


@router.put("/kyc/documents/{document_id}/reject")
async def reject_kyc_document(
    document_id: int,
    rejection_reason: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Reject a KYC document with a reason
    
    Sets status to REJECTED and stores rejection reason
    """
    if not rejection_reason or len(rejection_reason.strip()) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rejection reason must be at least 10 characters"
        )
    
    document = db.query(KYCDocument).filter(KYCDocument.id == document_id).first()
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC document not found"
        )
    
    if document.status == KYCStatus.REJECTED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document is already rejected"
        )
    
    # Update document status
    document.status = KYCStatus.REJECTED
    document.verified_by = admin.id
    document.verified_at = datetime.utcnow()
    document.rejection_reason = rejection_reason.strip()
    
    db.commit()
    db.refresh(document)
    
    return {
        "message": "KYC document rejected",
        "document_id": document.id,
        "rejected_by": admin.email,
        "reason": rejection_reason
    }


@router.put("/kyc/documents/{document_id}/review")
async def mark_under_review(
    document_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Mark a KYC document as under review"""
    document = db.query(KYCDocument).filter(KYCDocument.id == document_id).first()
    
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="KYC document not found"
        )
    
    document.status = KYCStatus.UNDER_REVIEW
    db.commit()
    db.refresh(document)
    
    return {
        "message": "Document marked as under review",
        "document_id": document.id
    }


@router.post("/kyc/documents/bulk-verify")
async def bulk_verify_documents(
    document_ids: List[int],
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Bulk verify multiple KYC documents
    
    Useful for batch processing
    """
    if len(document_ids) > 50:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot verify more than 50 documents at once"
        )
    
    verified_count = 0
    failed_ids = []
    
    for doc_id in document_ids:
        document = db.query(KYCDocument).filter(KYCDocument.id == doc_id).first()
        
        if document and document.status != KYCStatus.VERIFIED:
            document.status = KYCStatus.VERIFIED
            document.verified_by = admin.id
            document.verified_at = datetime.utcnow()
            document.rejection_reason = None
            verified_count += 1
        else:
            failed_ids.append(doc_id)
    
    db.commit()
    
    return {
        "message": f"Bulk verification completed",
        "verified_count": verified_count,
        "total_requested": len(document_ids),
        "failed_ids": failed_ids
    }


# ==================== User Management ====================

@router.get("/users")
async def get_all_users(
    role: Optional[str] = Query(None, description="Filter by role"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get all users with filtering (admin only)"""
    query = db.query(User)
    
    if role:
        query = query.filter(User.role == role)
    
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    
    users = query.order_by(User.created_at.desc()).offset(skip).limit(limit).all()
    
    result = []
    for user in users:
        # Safely get role value (handle both enum and string)
        user_role = user.role.value if hasattr(user.role, 'value') else str(user.role)
        
        result.append({
            "id": user.id,
            "email": user.email,
            "full_name": user.full_name,
            "role": user_role,
            "is_active": user.is_active,
            "is_verified": user.is_verified,
            "created_at": user.created_at.isoformat() if user.created_at else None,
            "phone": getattr(user, 'phone', None),
        })
    
    return result


@router.put("/users/{user_id}/activate")
async def activate_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Activate a user account"""
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user.is_active = True
    db.commit()
    
    return {"message": f"User {user.email} activated"}


@router.put("/users/{user_id}/deactivate")
async def deactivate_user(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Deactivate a user account"""
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    if user.role == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot deactivate admin users"
        )
    
    user.is_active = False
    db.commit()
    
    return {"message": f"User {user.email} deactivated"}


# ==================== Statistics ====================

@router.get("/stats/overview")
async def get_platform_stats(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get platform overview statistics"""
    total_users = db.query(User).count()
    influencers = db.query(User).filter(User.role == "influencer").count()
    advertisers = db.query(User).filter(User.role == "advertiser").count()
    
    total_kyc = db.query(KYCDocument).count()
    pending_kyc = db.query(KYCDocument).filter(KYCDocument.status == KYCStatus.PENDING).count()
    verified_kyc = db.query(KYCDocument).filter(KYCDocument.status == KYCStatus.VERIFIED).count()
    rejected_kyc = db.query(KYCDocument).filter(KYCDocument.status == KYCStatus.REJECTED).count()
    
    return {
        "users": {
            "total": total_users,
            "influencers": influencers,
            "advertisers": advertisers,
            "admins": total_users - influencers - advertisers
        },
        "kyc": {
            "total": total_kyc,
            "pending": pending_kyc,
            "verified": verified_kyc,
            "rejected": rejected_kyc,
            "under_review": total_kyc - pending_kyc - verified_kyc - rejected_kyc
        }
    }
