"""
Review and Rating API endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import List, Optional
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.review import Review, ReviewHelpful
from app.schemas.review import (
    ReviewCreate,
    ReviewUpdate,
    ReviewResponse,
    ReviewResponseCreate,
    RatingSummary,
    ReviewListResponse
)

router = APIRouter()


# ==================== Create & Manage Reviews ====================

@router.post("/reviews", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
async def create_review(
    review_data: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new review for an influencer
    
    Only advertisers can review influencers they've worked with
    """
    # Verify reviewer is an advertiser
    if current_user.role != "advertiser":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can write reviews"
        )
    
    # Verify influencer exists and is an influencer
    influencer = db.query(User).filter(User.id == review_data.influencer_id).first()
    if not influencer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer not found"
        )
    
    if influencer.role != "influencer":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only review influencers"
        )
    
    # Check if already reviewed
    existing_review = db.query(Review).filter(
        and_(
            Review.reviewer_id == current_user.id,
            Review.influencer_id == review_data.influencer_id
        )
    ).first()
    
    if existing_review:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already reviewed this influencer"
        )
    
    # Create review
    review = Review(
        reviewer_id=current_user.id,
        influencer_id=review_data.influencer_id,
        rating=review_data.rating,
        title=review_data.title,
        comment=review_data.comment,
        communication_rating=review_data.communication_rating,
        professionalism_rating=review_data.professionalism_rating,
        content_quality_rating=review_data.content_quality_rating,
        timeliness_rating=review_data.timeliness_rating
    )
    
    db.add(review)
    db.commit()
    db.refresh(review)
    
    return review


@router.get("/reviews/influencer/{influencer_id}", response_model=ReviewListResponse)
async def get_influencer_reviews(
    influencer_id: int,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    sort_by: str = Query("recent", regex="^(recent|helpful|rating)$"),
    db: Session = Depends(get_db)
):
    """
    Get all reviews for a specific influencer
    
    Supports pagination and sorting
    """
    # Verify influencer exists
    influencer = db.query(User).filter(User.id == influencer_id).first()
    if not influencer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Influencer not found"
        )
    
    # Build query
    query = db.query(Review).filter(
        Review.influencer_id == influencer_id,
        Review.is_approved == True
    )
    
    # Sort
    if sort_by == "recent":
        query = query.order_by(Review.created_at.desc())
    elif sort_by == "helpful":
        query = query.order_by(Review.helpful_count.desc())
    elif sort_by == "rating":
        query = query.order_by(Review.rating.desc())
    
    # Get total count
    total = query.count()
    
    # Paginate
    skip = (page - 1) * page_size
    reviews = query.offset(skip).limit(page_size).all()
    
    # Get rating summary
    summary = await get_rating_summary(influencer_id, db)
    
    return ReviewListResponse(
        reviews=reviews,
        total=total,
        page=page,
        page_size=page_size,
        has_more=skip + page_size < total,
        rating_summary=summary
    )


@router.get("/reviews/my-reviews")
async def get_my_reviews(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all reviews written by current user"""
    reviews = db.query(Review).filter(Review.reviewer_id == current_user.id).all()
    return reviews


@router.put("/reviews/{review_id}", response_model=ReviewResponse)
async def update_review(
    review_id: int,
    review_data: ReviewUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update own review"""
    review = db.query(Review).filter(Review.id == review_id).first()
    
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found"
        )
    
    if review.reviewer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only update your own reviews"
        )
    
    # Update fields
    update_data = review_data.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(review, field, value)
    
    db.commit()
    db.refresh(review)
    
    return review


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete own review"""
    review = db.query(Review).filter(Review.id == review_id).first()
    
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found"
        )
    
    if review.reviewer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only delete your own reviews"
        )
    
    db.delete(review)
    db.commit()
    
    return None


# ==================== Influencer Response ====================

@router.post("/reviews/{review_id}/respond")
async def respond_to_review(
    review_id: int,
    response_data: ReviewResponseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Influencer responds to a review"""
    review = db.query(Review).filter(Review.id == review_id).first()
    
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found"
        )
    
    if review.influencer_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only respond to reviews about you"
        )
    
    review.response = response_data.response
    review.response_at = datetime.utcnow()
    
    db.commit()
    db.refresh(review)
    
    return {"message": "Response added successfully", "review": review}


# ==================== Helpful Votes ====================

@router.post("/reviews/{review_id}/helpful")
async def mark_review_helpful(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Mark a review as helpful"""
    review = db.query(Review).filter(Review.id == review_id).first()
    
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found"
        )
    
    # Check if already marked
    existing = db.query(ReviewHelpful).filter(
        and_(
            ReviewHelpful.review_id == review_id,
            ReviewHelpful.user_id == current_user.id
        )
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already marked as helpful"
        )
    
    # Add helpful vote
    helpful = ReviewHelpful(review_id=review_id, user_id=current_user.id)
    db.add(helpful)
    
    # Increment count
    review.helpful_count += 1
    
    db.commit()
    
    return {"message": "Marked as helpful"}


@router.delete("/reviews/{review_id}/helpful")
async def unmark_review_helpful(
    review_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove helpful mark from review"""
    helpful = db.query(ReviewHelpful).filter(
        and_(
            ReviewHelpful.review_id == review_id,
            ReviewHelpful.user_id == current_user.id
        )
    ).first()
    
    if not helpful:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Helpful mark not found"
        )
    
    # Get review and decrement
    review = db.query(Review).filter(Review.id == review_id).first()
    if review and review.helpful_count > 0:
        review.helpful_count -= 1
    
    db.delete(helpful)
    db.commit()
    
    return {"message": "Removed helpful mark"}


# ==================== Rating Statistics ====================

async def get_rating_summary(influencer_id: int, db: Session) -> RatingSummary:
    """Calculate rating summary for an influencer"""
    reviews = db.query(Review).filter(
        Review.influencer_id == influencer_id,
        Review.is_approved == True
    ).all()
    
    if not reviews:
        return RatingSummary(
            influencer_id=influencer_id,
            total_reviews=0,
            average_rating=0.0,
            five_star_count=0,
            four_star_count=0,
            three_star_count=0,
            two_star_count=0,
            one_star_count=0,
            five_star_percent=0,
            four_star_percent=0,
            three_star_percent=0,
            two_star_percent=0,
            one_star_percent=0
        )
    
    total = len(reviews)
    avg_rating = sum(r.rating for r in reviews) / total
    
    # Count by star rating
    five_star = sum(1 for r in reviews if r.rating >= 4.5)
    four_star = sum(1 for r in reviews if 3.5 <= r.rating < 4.5)
    three_star = sum(1 for r in reviews if 2.5 <= r.rating < 3.5)
    two_star = sum(1 for r in reviews if 1.5 <= r.rating < 2.5)
    one_star = sum(1 for r in reviews if r.rating < 1.5)
    
    # Category averages
    comm_ratings = [r.communication_rating for r in reviews if r.communication_rating]
    prof_ratings = [r.professionalism_rating for r in reviews if r.professionalism_rating]
    qual_ratings = [r.content_quality_rating for r in reviews if r.content_quality_rating]
    time_ratings = [r.timeliness_rating for r in reviews if r.timeliness_rating]
    
    return RatingSummary(
        influencer_id=influencer_id,
        total_reviews=total,
        average_rating=round(avg_rating, 2),
        five_star_count=five_star,
        four_star_count=four_star,
        three_star_count=three_star,
        two_star_count=two_star,
        one_star_count=one_star,
        five_star_percent=round((five_star / total) * 100, 1),
        four_star_percent=round((four_star / total) * 100, 1),
        three_star_percent=round((three_star / total) * 100, 1),
        two_star_percent=round((two_star / total) * 100, 1),
        one_star_percent=round((one_star / total) * 100, 1),
        avg_communication=round(sum(comm_ratings) / len(comm_ratings), 2) if comm_ratings else None,
        avg_professionalism=round(sum(prof_ratings) / len(prof_ratings), 2) if prof_ratings else None,
        avg_content_quality=round(sum(qual_ratings) / len(qual_ratings), 2) if qual_ratings else None,
        avg_timeliness=round(sum(time_ratings) / len(time_ratings), 2) if time_ratings else None
    )


@router.get("/reviews/influencer/{influencer_id}/summary", response_model=RatingSummary)
async def get_influencer_rating_summary(
    influencer_id: int,
    db: Session = Depends(get_db)
):
    """Get rating summary for an influencer"""
    return await get_rating_summary(influencer_id, db)
