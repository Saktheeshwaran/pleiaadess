"""
Rating and Review models for influencers
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Float, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class Review(Base):
    """Model for storing reviews and ratings"""
    __tablename__ = "reviews"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Reviewer (advertiser who worked with influencer)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Reviewee (influencer being reviewed)
    influencer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Review Content
    rating = Column(Float, nullable=False)  # 1.0 to 5.0
    title = Column(String(200))
    comment = Column(Text)
    
    # Specific Ratings (optional breakdown)
    communication_rating = Column(Float)  # 1-5
    professionalism_rating = Column(Float)  # 1-5
    content_quality_rating = Column(Float)  # 1-5
    timeliness_rating = Column(Float)  # 1-5
    
    # Moderation
    is_verified = Column(Boolean, default=False)  # Verified purchase/campaign
    is_flagged = Column(Boolean, default=False)  # Flagged for review
    is_approved = Column(Boolean, default=True)  # Approved to show
    moderated_by = Column(Integer, ForeignKey("users.id"))  # Admin who moderated
    
    # Response from influencer
    response = Column(Text)  # Influencer can respond to review
    response_at = Column(DateTime(timezone=True))
    
    # Helpful votes
    helpful_count = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    reviewer = relationship("User", foreign_keys=[reviewer_id], backref="reviews_given")
    influencer = relationship("User", foreign_keys=[influencer_id], backref="reviews_received")
    moderator = relationship("User", foreign_keys=[moderated_by])


class ReviewHelpful(Base):
    """Track who found reviews helpful"""
    __tablename__ = "review_helpful"
    
    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("reviews.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    review = relationship("Review", backref="helpful_votes")
    user = relationship("User")
