"""
Mobile app and notification models
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Float, Boolean, Enum as SQLEnum, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class DevicePlatform(str, enum.Enum):
    """Mobile platform types"""
    IOS = "ios"
    ANDROID = "android"
    WEB = "web"
    DESKTOP = "desktop"


class NotificationType(str, enum.Enum):
    """Types of notifications"""
    CAMPAIGN_APPLICATION = "campaign_application"
    APPLICATION_ACCEPTED = "application_accepted"
    APPLICATION_REJECTED = "application_rejected"
    PAYMENT_RECEIVED = "payment_received"
    PAYOUT_COMPLETED = "payout_completed"
    ESCROW_RELEASED = "escrow_released"
    NEW_REVIEW = "new_review"
    REVIEW_RESPONSE = "review_response"
    DISPUTE_FILED = "dispute_filed"
    DISPUTE_RESOLVED = "dispute_resolved"
    MESSAGE_RECEIVED = "message_received"
    CAMPAIGN_DEADLINE = "campaign_deadline"
    ACHIEVEMENT_UNLOCKED = "achievement_unlocked"
    REFERRAL_SIGNUP = "referral_signup"
    SYSTEM_ANNOUNCEMENT = "system_announcement"


class NotificationStatus(str, enum.Enum):
    """Notification delivery status"""
    PENDING = "pending"
    SENT = "sent"
    DELIVERED = "delivered"
    READ = "read"
    FAILED = "failed"


class UserDevice(Base):
    """User's registered devices for push notifications"""
    __tablename__ = "user_devices"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Device info
    device_token = Column(String(100), unique=True, nullable=False)
    platform = Column(SQLEnum(DevicePlatform), nullable=False)
    device_name = Column(String(100))  # iPhone 14, Pixel 7, etc.
    device_model = Column(String(100))
    os_version = Column(String(100))
    app_version = Column(String(100))
    
    # Device identifiers
    device_id = Column(String(100))  # Unique device ID
    push_token = Column(String(100))  # FCM/APNS token
    
    # Settings
    is_active = Column(Boolean, default=True)
    notifications_enabled = Column(Boolean, default=True)
    
    # Usage tracking
    last_active = Column(DateTime(timezone=True))
    install_date = Column(DateTime(timezone=True), server_default=func.now())
    
    # Location (optional)
    country = Column(String(100))
    timezone = Column(String(100))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", backref="devices")


class NotificationPreference(Base):
    """User notification preferences"""
    __tablename__ = "notification_preferences"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # General settings
    push_notifications = Column(Boolean, default=True)
    email_notifications = Column(Boolean, default=True)
    sms_notifications = Column(Boolean, default=False)
    
    # Campaign notifications
    campaign_applications = Column(Boolean, default=True)
    campaign_status_updates = Column(Boolean, default=True)
    campaign_messages = Column(Boolean, default=True)
    
    # Payment notifications
    payment_received = Column(Boolean, default=True)
    payout_updates = Column(Boolean, default=True)
    escrow_updates = Column(Boolean, default=True)
    
    # Review notifications
    new_reviews = Column(Boolean, default=True)
    review_responses = Column(Boolean, default=True)
    
    # Dispute notifications
    dispute_updates = Column(Boolean, default=True)
    dispute_messages = Column(Boolean, default=True)
    
    # Gamification notifications
    achievements = Column(Boolean, default=True)
    leaderboard_updates = Column(Boolean, default=False)
    
    # Referral notifications
    referral_signups = Column(Boolean, default=True)
    referral_rewards = Column(Boolean, default=True)
    
    # Marketing
    promotional_emails = Column(Boolean, default=False)
    newsletter = Column(Boolean, default=False)
    
    # Quiet hours
    quiet_hours_enabled = Column(Boolean, default=False)
    quiet_hours_start = Column(String(5))  # HH:MM format
    quiet_hours_end = Column(String(5))  # HH:MM format
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", backref="notification_preferences")


class Notification(Base):
    """Notification records"""
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Notification content
    notification_type = Column(SQLEnum(NotificationType), nullable=False)
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    
    # Rich content
    image_url = Column(String(100))
    action_url = Column(String(100))  # Deep link
    action_text = Column(String(100))  # Button text
    
    # Related entities
    campaign_id = Column(Integer, ForeignKey("campaigns.id"))
    transaction_id = Column(Integer, ForeignKey("transactions.id"))
    review_id = Column(Integer, ForeignKey("reviews.id"))
    dispute_id = Column(Integer, ForeignKey("disputes.id"))
    
    # Metadata
    extra_data = Column(JSON)  # Additional data
    
    # Status
    status = Column(SQLEnum(NotificationStatus), default=NotificationStatus.PENDING)
    priority = Column(Integer, default=1)  # 1-5, 5 being highest
    
    # Delivery tracking
    sent_at = Column(DateTime(timezone=True))
    delivered_at = Column(DateTime(timezone=True))
    read_at = Column(DateTime(timezone=True))
    failed_reason = Column(Text)
    
    # Channels
    sent_via_push = Column(Boolean, default=False)
    sent_via_email = Column(Boolean, default=False)
    sent_via_sms = Column(Boolean, default=False)
    
    # Expiry
    expires_at = Column(DateTime(timezone=True))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user = relationship("User", backref="notifications")
    campaign = relationship("Campaign", backref="notifications")


class MobileSession(Base):
    """Mobile app session tracking"""
    __tablename__ = "mobile_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    device_id = Column(Integer, ForeignKey("user_devices.id"))
    
    # Session info
    session_id = Column(String, unique=True, nullable=False)
    session_start = Column(DateTime(timezone=True), server_default=func.now())
    session_end = Column(DateTime(timezone=True))
    duration_seconds = Column(Integer)
    
    # Activity tracking
    screens_viewed = Column(JSON)  # List of screens
    actions_performed = Column(JSON)  # List of actions
    
    # Performance
    crashes = Column(Integer, default=0)
    errors = Column(Integer, default=0)
    
    # Network
    network_type = Column(String(50))  # wifi, 4g, 5g, etc.
    data_usage_mb = Column(Float)
    
    # Location
    country = Column(String(100))
    city = Column(String(100))
    
    # App state
    is_background = Column(Boolean, default=False)
    
    # Timestamps
    last_activity = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    user = relationship("User", backref="mobile_sessions")
    device = relationship("UserDevice", backref="sessions")


class AppVersion(Base):
    """App version management"""
    __tablename__ = "app_versions"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Version info
    version_number = Column(String, nullable=False)  # e.g., 1.2.3
    version_code = Column(Integer, nullable=False)  # Build number
    platform = Column(SQLEnum(DevicePlatform), nullable=False)
    
    # Release info
    release_notes = Column(Text)
    is_mandatory = Column(Boolean, default=False)  # Force update
    min_compatible_version = Column(String(50))
    
    # Download URLs
    download_url = Column(String(100))
    app_store_url = Column(String(100))
    play_store_url = Column(String(100))
    
    # Status
    is_active = Column(Boolean, default=True)
    is_beta = Column(Boolean, default=False)
    
    # Features
    features_added = Column(JSON)
    bugs_fixed = Column(JSON)
    
    # Timestamps
    released_at = Column(DateTime(timezone=True))
    deprecated_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class PushNotificationLog(Base):
    """Detailed push notification delivery logs"""
    __tablename__ = "push_notification_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    notification_id = Column(Integer, ForeignKey("notifications.id"), nullable=False)
    device_id = Column(Integer, ForeignKey("user_devices.id"), nullable=False)
    
    # Delivery details
    push_service = Column(String(50))  # FCM, APNS, etc.
    push_token = Column(String(100))
    
    # Response
    success = Column(Boolean)
    response_code = Column(String(50))
    response_message = Column(Text)
    
    # Retry
    retry_count = Column(Integer, default=0)
    
    # Timestamps
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Relationships
    notification = relationship("Notification", backref="push_logs")
    device = relationship("UserDevice", backref="push_logs")


class InAppMessage(Base):
    """In-app messages and announcements"""
    __tablename__ = "in_app_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Message content
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    message_type = Column(String(50))  # info, warning, promotion, update
    
    # Display settings
    image_url = Column(String(100))
    cta_text = Column(String(50))  # Call to action
    cta_url = Column(String(100))
    
    # Targeting
    target_roles = Column(JSON)  # List of roles to show to
    target_locations = Column(JSON)  # List of countries
    min_app_version = Column(String(50))
    
    # Display rules
    display_once = Column(Boolean, default=False)
    can_dismiss = Column(Boolean, default=True)
    priority = Column(Integer, default=1)
    
    # Schedule
    start_date = Column(DateTime(timezone=True))
    end_date = Column(DateTime(timezone=True))
    
    # Status
    is_active = Column(Boolean, default=True)
    
    # Analytics
    views_count = Column(Integer, default=0)
    clicks_count = Column(Integer, default=0)
    dismissals_count = Column(Integer, default=0)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class UserInAppMessageView(Base):
    """Track which in-app messages user has seen"""
    __tablename__ = "user_in_app_message_views"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    message_id = Column(Integer, ForeignKey("in_app_messages.id"), nullable=False)
    
    # Actions
    viewed = Column(Boolean, default=True)
    clicked = Column(Boolean, default=False)
    dismissed = Column(Boolean, default=False)
    
    # Timestamps
    viewed_at = Column(DateTime(timezone=True), server_default=func.now())
    clicked_at = Column(DateTime(timezone=True))
    dismissed_at = Column(DateTime(timezone=True))
    
    # Relationships
    user = relationship("User", backref="message_views")
    message = relationship("InAppMessage", backref="user_views")
