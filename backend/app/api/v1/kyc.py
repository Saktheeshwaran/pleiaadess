"""
KYC and Social Accounts API endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.api.v1.auth import get_current_active_user
from app.core.storage import file_storage, ALLOWED_DOCUMENT_TYPES
from app.models.user import User
from app.models.kyc import KYCDocument, SocialAccount, DocumentType, KYCStatus, SocialPlatform
from app.schemas.kyc import (
    KYCDocumentResponse,
    KYCDocumentUpdate,
    KYCStatusSummary,
    SocialAccountCreate,
    SocialAccountUpdate,
    SocialAccountResponse,
    ProfileCompletenessScore
)

router = APIRouter()


# ==================== KYC Document Endpoints ====================

@router.post("/documents/upload", response_model=KYCDocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_kyc_document(
    document_type: DocumentType = Form(...),
    document_number: Optional[str] = Form(None),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Upload a KYC document (Aadhaar, PAN, GST, Business License, etc.)
    """
    # Validate that the user doesn't already have this document type pending/verified
    existing_doc = db.query(KYCDocument).filter(
        KYCDocument.user_id == current_user.id,
        KYCDocument.document_type == document_type,
        KYCDocument.status.in_([KYCStatus.PENDING, KYCStatus.UNDER_REVIEW, KYCStatus.VERIFIED])
    ).first()
    
    if existing_doc:
        raise HTTPException(
            status_code=400,
            detail=f"You already have a {document_type.value} document that is {existing_doc.status.value}"
        )
    
    # Upload file
    try:
        file_url, file_name, file_size = await file_storage.upload_file(
            file=file,
            category="kyc",
            user_id=current_user.id,
            allowed_types=ALLOWED_DOCUMENT_TYPES
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")
    
    # Create KYC document record
    kyc_document = KYCDocument(
        user_id=current_user.id,
        document_type=document_type,
        document_number=document_number,
        file_url=file_url,
        file_name=file_name,
        file_size=file_size,
        status=KYCStatus.PENDING
    )
    
    db.add(kyc_document)
    db.commit()
    db.refresh(kyc_document)
    
    return kyc_document


@router.get("/documents", response_model=List[KYCDocumentResponse])
def get_my_kyc_documents(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get all KYC documents for the current user"""
    documents = db.query(KYCDocument).filter(
        KYCDocument.user_id == current_user.id
    ).order_by(KYCDocument.created_at.desc()).all()
    
    return documents


@router.get("/documents/status", response_model=KYCStatusSummary)
def get_kyc_status(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get KYC verification status summary"""
    documents = db.query(KYCDocument).filter(
        KYCDocument.user_id == current_user.id
    ).all()
    
    status_counts = {
        "pending": sum(1 for d in documents if d.status == KYCStatus.PENDING),
        "verified": sum(1 for d in documents if d.status == KYCStatus.VERIFIED),
        "rejected": sum(1 for d in documents if d.status == KYCStatus.REJECTED),
        "under_review": sum(1 for d in documents if d.status == KYCStatus.UNDER_REVIEW)
    }
    
    # User is fully verified if they have at least 1 verified document and no pending/rejected
    is_fully_verified = (
        status_counts["verified"] > 0 and
        status_counts["pending"] == 0 and
        status_counts["rejected"] == 0
    )
    
    return KYCStatusSummary(
        user_id=current_user.id,
        total_documents=len(documents),
        pending=status_counts["pending"],
        verified=status_counts["verified"],
        rejected=status_counts["rejected"],
        under_review=status_counts["under_review"],
        is_fully_verified=is_fully_verified,
        documents=documents
    )


@router.delete("/documents/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_kyc_document(
    document_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a KYC document (only if pending or rejected)"""
    document = db.query(KYCDocument).filter(
        KYCDocument.id == document_id,
        KYCDocument.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Only allow deletion of pending or rejected documents
    if document.status not in [KYCStatus.PENDING, KYCStatus.REJECTED]:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete verified or under-review documents"
        )
    
    # Delete file from storage
    await file_storage.delete_file(document.file_url)
    
    # Delete from database
    db.delete(document)
    db.commit()
    
    return None


# ==================== Social Account Endpoints ====================

@router.post("/social-accounts", response_model=SocialAccountResponse, status_code=status.HTTP_201_CREATED)
def link_social_account(
    account_data: SocialAccountCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Link a new social media account"""
    try:
        print(f"🔍 Linking social account for user {current_user.id}")
        print(f"   Platform: {account_data.platform}")
        print(f"   Handle: {account_data.handle}")
        print(f"   Profile URL: {account_data.profile_url}")
        print(f"   Followers: {account_data.followers}")
        
        # Check if account already exists
        existing_account = db.query(SocialAccount).filter(
            SocialAccount.user_id == current_user.id,
            SocialAccount.platform == account_data.platform
        ).first()
        
        if existing_account:
            print(f"❌ Account already exists: {existing_account.id}")
            raise HTTPException(
                status_code=400,
                detail=f"You already have a {account_data.platform.value} account linked"
            )
        
        # Create new social account
        social_account = SocialAccount(
            user_id=current_user.id,
            platform=account_data.platform,
            handle=account_data.handle,
            profile_url=account_data.profile_url,
            followers=account_data.followers or 0,
            engagement_rate=account_data.engagement_rate or 0.0,
            is_linked=True
        )
        
        print(f"💾 Saving social account to database...")
        db.add(social_account)
        db.commit()
        db.refresh(social_account)
        
        print(f"✅ Social account linked successfully: ID {social_account.id}")
        
        # 🔄 AUTO-SYNC: Update influencer profile
        from app.services.profile_sync import sync_social_account_to_profile
        try:
            sync_social_account_to_profile(
                user_id=current_user.id,
                platform=account_data.platform,
                handle=account_data.handle,
                followers=account_data.followers or 0,
                engagement_rate=account_data.engagement_rate or 0.0,
                is_verified=True,  # Manually linked = verified
                db=db
            )
            print(f"✨ Profile auto-synced successfully")
        except Exception as sync_error:
            print(f"⚠️ Profile sync failed (non-critical): {sync_error}")
            # Don't fail the request if sync fails
        
        return social_account
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error linking social account: {type(e).__name__}: {str(e)}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to link account: {str(e)}"
        )


@router.get("/social-accounts", response_model=List[SocialAccountResponse])
def get_my_social_accounts(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get all linked social accounts for the current user"""
    accounts = db.query(SocialAccount).filter(
        SocialAccount.user_id == current_user.id
    ).all()
    
    return accounts


@router.put("/social-accounts/{account_id}", response_model=SocialAccountResponse)
def update_social_account(
    account_id: int,
    account_data: SocialAccountUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update a social media account's information"""
    account = db.query(SocialAccount).filter(
        SocialAccount.id == account_id,
        SocialAccount.user_id == current_user.id
    ).first()
    
    if not account:
        raise HTTPException(status_code=404, detail="Social account not found")
    
    # Update fields
    update_data = account_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(account, field, value)
    
    db.commit()
    db.refresh(account)
    
    # 🔄 AUTO-SYNC: Sync updated data to influencer profile
    # This ensures the View Profile page shows the latest engagement rate and follower counts
    from app.services.profile_sync import sync_social_account_to_profile
    try:
        sync_social_account_to_profile(
            user_id=current_user.id,
            platform=account.platform,
            handle=account.handle,
            followers=account.followers or 0,
            engagement_rate=account.engagement_rate or 0.0,
            is_verified=account.is_verified or False,
            db=db,
            profile_picture=getattr(account, 'profile_picture', None)
        )
        print(f"✨ Profile synced: {account.platform} - {account.engagement_rate}% engagement")
    except Exception as sync_error:
        print(f"⚠️ Profile sync failed (non-critical): {sync_error}")
        # Don't fail the request if sync fails
    
    return account


@router.delete("/social-accounts/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
def unlink_social_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Unlink a social media account"""
    account = db.query(SocialAccount).filter(
        SocialAccount.id == account_id,
        SocialAccount.user_id == current_user.id
    ).first()
    
    if not account:
        raise HTTPException(status_code=404, detail="Social account not found")
    
    platform = account.platform  # Save before deleting
    
    db.delete(account)
    db.commit()
    
    # 🔄 AUTO-CLEAR: Remove from influencer profile
    from app.services.profile_sync import clear_social_account_from_profile
    try:
        clear_social_account_from_profile(
            user_id=current_user.id,
            platform=platform,
            db=db
        )
        print(f"✨ Profile auto-cleared successfully")
    except Exception as sync_error:
        print(f"⚠️ Profile clear failed (non-critical): {sync_error}")
        # Don't fail the request if clear fails
    
    return None


# ==================== Profile Completeness ====================

@router.get("/profile/completeness", response_model=ProfileCompletenessScore)
def get_profile_completeness(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Calculate and return the profile completeness score"""
    from app.models.user import InfluencerProfile
    
    score = ProfileCompletenessScore(
        total_score=0,
        basic_info_score=0,
        kyc_score=0,
        social_accounts_score=0,
        profile_details_score=0,
        missing_fields=[],
        recommendations=[]
    )
    
    # Basic Info (25 points)
    basic_score = sum(5 if v else 0 for v in [
        current_user.full_name,
        current_user.email,
        current_user.phone,
        current_user.is_verified
    ])
    if current_user.preferred_language:
        basic_score += 5
    
    score.basic_info_score = min(basic_score, 25)
    
    if not current_user.phone:
        score.missing_fields.append("phone")
        score.recommendations.append("Add your phone number")
    if not current_user.is_verified:
        score.missing_fields.append("email_verification")
        score.recommendations.append("Verify your email address")
    
    # KYC Score (25 points)
    try:
        kyc_documents = db.query(KYCDocument).filter(
            KYCDocument.user_id == current_user.id,
            KYCDocument.status == KYCStatus.VERIFIED
        ).all()
        
        score.kyc_score = min(len(kyc_documents) * 10, 25)
        
        if len(kyc_documents) == 0:
            score.missing_fields.append("kyc_documents")
            score.recommendations.append("Upload at least one KYC document (Aadhaar, PAN, or Passport)")
    except Exception:
        score.kyc_score = 0
    
    # Social Accounts Score (25 points)
    try:
        social_accounts = db.query(SocialAccount).filter(
            SocialAccount.user_id == current_user.id,
            SocialAccount.is_linked == True
        ).all()
        
        score.social_accounts_score = min(len(social_accounts) * 8, 25)
        
        if len(social_accounts) == 0:
            score.missing_fields.append("social_accounts")
            score.recommendations.append("Link at least one social media account")
    except Exception:
        score.social_accounts_score = 0
    
    # Profile Details Score (25 points)
    # Get role as string (handle both string and enum)
    user_role = current_user.role.value if hasattr(current_user.role, 'value') else str(current_user.role)
    
    try:
        if user_role == "influencer":
            # Query the profile directly instead of using relationship
            influencer_profile = db.query(InfluencerProfile).filter(
                InfluencerProfile.user_id == current_user.id
            ).first()
            
            if influencer_profile:
                profile_score = sum(5 if v else 0 for v in [
                    influencer_profile.bio,
                    influencer_profile.specialization,
                    influencer_profile.niches,
                    influencer_profile.portfolio_url
                ])
                score.profile_details_score = min(profile_score + 5, 25)
            else:
                score.missing_fields.append("influencer_profile")
                score.recommendations.append("Complete your influencer profile")
        
        elif user_role == "advertiser":
            # For advertisers, check if they have campaigns
            from app.models.campaign import Campaign
            campaigns = db.query(Campaign).filter(
                Campaign.advertiser_id == current_user.id
            ).count()
            score.profile_details_score = min(campaigns * 5, 25)
            if campaigns == 0:
                score.recommendations.append("Create your first campaign")
    except Exception as e:
        print(f"Profile details error: {e}")
        score.profile_details_score = 0
    
    # Calculate total
    score.total_score = (
        score.basic_info_score +
        score.kyc_score +
        score.social_accounts_score +
        score.profile_details_score
    )
    
    return score
