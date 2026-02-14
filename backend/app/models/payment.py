"""
Finance and payment models
"""
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Float, Boolean, Enum as SQLEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base
import enum


class TransactionType(str, enum.Enum):
    """Type of transaction"""
    DEPOSIT = "deposit"  # Money added to wallet
    WITHDRAWAL = "withdrawal"  # Money withdrawn
    PAYMENT = "payment"  # Payment for campaign
    REFUND = "refund"  # Refund to user
    ESCROW_HOLD = "escrow_hold"  # Money held in escrow
    ESCROW_RELEASE = "escrow_release"  # Escrow released
    FEE = "fee"  # Platform fee
    PAYOUT = "payout"  # Payout to influencer


class TransactionStatus(str, enum.Enum):
    """Transaction status"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class PaymentMethod(str, enum.Enum):
    """Payment method"""
    WALLET = "wallet"
    UPI = "upi"
    CARD = "card"
    NET_BANKING = "net_banking"
    RAZORPAY = "razorpay"
    STRIPE = "stripe"


class EscrowStatus(str, enum.Enum):
    """Escrow status"""
    PENDING = "pending"  # Waiting for funding
    FUNDED = "funded"  # Money deposited
    HELD = "held"  # Money held
    RELEASED = "released"  # Released to influencer
    REFUNDED = "refunded"  # Refunded to advertiser
    DISPUTED = "disputed"  # Under dispute


class Wallet(Base):
    """User wallet for storing balance"""
    __tablename__ = "wallets"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    
    # Balance
    balance = Column(Float, default=0.0)  # Available balance
    escrow_balance = Column(Float, default=0.0)  # Money held in escrow
    pending_balance = Column(Float, default=0.0)  # Pending transactions
    
    # Lifetime Stats
    total_deposited = Column(Float, default=0.0)
    total_withdrawn = Column(Float, default=0.0)
    total_earned = Column(Float, default=0.0)
    total_spent = Column(Float, default=0.0)
    
    # Settings
    auto_withdraw = Column(Boolean, default=False)
    withdraw_threshold = Column(Float, default=1000.0)  # Auto-withdraw threshold
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    user = relationship("User", backref="wallet")
    transactions = relationship("Transaction", back_populates="wallet")


class Transaction(Base):
    """Transaction history"""
    __tablename__ = "transactions"
    
    id = Column(Integer, primary_key=True, index=True)
    wallet_id = Column(Integer, ForeignKey("wallets.id"), nullable=False)
    
    # Transaction Details
    transaction_type = Column(SQLEnum(TransactionType), nullable=False)
    amount = Column(Float, nullable=False)
    currency = Column(String(3), default="INR")
    
    # Status
    status = Column(SQLEnum(TransactionStatus), default=TransactionStatus.PENDING)
    
    # Payment Details
    payment_method = Column(SQLEnum(PaymentMethod))
    payment_gateway_id = Column(String(100))  # Razorpay/Stripe transaction ID
    payment_gateway_response = Column(Text)  # Full response JSON
    
    # References
    campaign_id = Column(Integer, ForeignKey("campaigns.id"))  # Related campaign
    escrow_id = Column(Integer, ForeignKey("escrows.id"))  # Related escrow
    payout_id = Column(Integer, ForeignKey("payouts.id"))  # Related payout
    
    # Description & Notes
    description = Column(Text)
    notes = Column(Text)  # Internal notes
    
    # Metadata
    extra_data = Column(Text)  # JSON metadata
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True))
    
    # Relationships
    wallet = relationship("Wallet", back_populates="transactions")
    campaign = relationship("Campaign", backref="transactions")
    escrow = relationship("Escrow", backref="transactions")
    payout = relationship("Payout", backref="transactions")


class Escrow(Base):
    """Escrow for campaign payments"""
    __tablename__ = "escrows"
    
    id = Column(Integer, primary_key=True, index=True)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=False)
    advertiser_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    influencer_id = Column(Integer, ForeignKey("users.id"))  # Specific influencer or None
    
    # Amount
    amount = Column(Float, nullable=False)
    platform_fee = Column(Float, default=0.0)  # Platform's commission
    influencer_amount = Column(Float)  # Amount influencer will receive
    
    # Status
    status = Column(SQLEnum(EscrowStatus), default=EscrowStatus.PENDING)
    
    # Conditions for release
    auto_release_days = Column(Integer, default=7)  # Days after proof approval
    requires_manual_approval = Column(Boolean, default=False)
    
    # Release Details
    released_at = Column(DateTime(timezone=True))
    released_by = Column(Integer, ForeignKey("users.id"))  # Admin who released
    release_reason = Column(Text)
    
    # Refund Details
    refunded_at = Column(DateTime(timezone=True))
    refund_reason = Column(Text)
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    campaign = relationship("Campaign", backref="escrows")
    advertiser = relationship("User", foreign_keys=[advertiser_id], backref="escrows_as_advertiser")
    influencer = relationship("User", foreign_keys=[influencer_id], backref="escrows_as_influencer")
    releaser = relationship("User", foreign_keys=[released_by])


class Payout(Base):
    """Payout to influencers"""
    __tablename__ = "payouts"
    
    id = Column(Integer, primary_key=True, index=True)
    influencer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    # Amount
    amount = Column(Float, nullable=False)
    currency = Column(String(3), default="INR")
    
    # Status
    status = Column(SQLEnum(TransactionStatus), default=TransactionStatus.PENDING)
    
    # Bank Details
    bank_account_number = Column(String(50))
    bank_ifsc = Column(String(10))
    bank_name = Column(String(100))
    account_holder_name = Column(String(100))
    
    # UPI Details
    upi_id = Column(String(100))
    
    # Payment Gateway
    payment_gateway = Column(String(50))  # razorpay, stripe, etc.
    payout_gateway_id = Column(String(100))  # Gateway's payout ID
    payout_gateway_response = Column(Text)
    
    # Processing
    initiated_at = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    failed_at = Column(DateTime(timezone=True))
    failure_reason = Column(Text)
    
    # References
    escrow_ids = Column(Text)  # JSON list of escrow IDs included in this payout
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    influencer = relationship("User", backref="payouts")


class Invoice(Base):
    """Invoice for transactions"""
    __tablename__ = "invoices"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Invoice Details
    invoice_number = Column(String(50), unique=True, nullable=False)
    invoice_date = Column(DateTime(timezone=True), server_default=func.now())
    due_date = Column(DateTime(timezone=True))
    
    # Parties
    from_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)  # Seller
    to_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)  # Buyer
    
    # Amount
    subtotal = Column(Float, nullable=False)
    tax = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    total = Column(Float, nullable=False)
    currency = Column(String(3), default="INR")
    
    # References
    campaign_id = Column(Integer, ForeignKey("campaigns.id"))
    transaction_id = Column(Integer, ForeignKey("transactions.id"))
    
    # Details
    description = Column(Text)
    line_items = Column(Text)  # JSON list of line items
    
    # Status
    is_paid = Column(Boolean, default=False)
    paid_at = Column(DateTime(timezone=True))
    
    # Files
    pdf_url = Column(String(100))  # Generated PDF invoice
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Relationships
    from_user = relationship("User", foreign_keys=[from_user_id], backref="invoices_sent")
    to_user = relationship("User", foreign_keys=[to_user_id], backref="invoices_received")
    campaign = relationship("Campaign", backref="invoices")
    transaction = relationship("Transaction", backref="invoice", uselist=False)


class PlatformSettings(Base):
    """Platform-wide payment settings"""
    __tablename__ = "platform_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # Commission Rates
    platform_commission_rate = Column(Float, default=10.0)  # Percentage
    min_commission = Column(Float, default=100.0)  # Minimum commission
    
    # Payment Limits
    min_deposit = Column(Float, default=100.0)
    max_deposit = Column(Float, default=100000.0)
    min_withdrawal = Column(Float, default=500.0)
    max_withdrawal = Column(Float, default=50000.0)
    
    # Escrow Settings
    default_escrow_hold_days = Column(Integer, default=7)
    auto_release_enabled = Column(Boolean, default=True)
    
    # Tax Settings
    gst_rate = Column(Float, default=18.0)  # GST percentage
    tds_rate = Column(Float, default=0.0)  # TDS percentage
    
    # Gateway Settings
    razorpay_enabled = Column(Boolean, default=True)
    razorpay_key_id = Column(String(100))
    
    # Timestamps
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
