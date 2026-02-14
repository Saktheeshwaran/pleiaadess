"""
Pydantic schemas for payments and finance
"""
from pydantic import BaseModel, ConfigDict, Field, validator
from typing import Optional, List
from datetime import datetime
from app.models.payment import (
    TransactionType,
    TransactionStatus,
    PaymentMethod,
    EscrowStatus
)


# ==================== Wallet Schemas ====================

class WalletResponse(BaseModel):
    """Schema for wallet response"""
    id: int
    user_id: int
    balance: float
    escrow_balance: float
    pending_balance: float
    total_deposited: float
    total_withdrawn: float
    total_earned: float
    total_spent: float
    auto_withdraw: bool
    withdraw_threshold: float
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


class DepositRequest(BaseModel):
    """Schema for deposit request"""
    amount: float = Field(..., gt=0, description="Amount to deposit")
    payment_method: PaymentMethod
    payment_gateway_id: Optional[str] = None


class WithdrawRequest(BaseModel):
    """Schema for withdrawal request"""
    amount: float = Field(..., gt=0, description="Amount to withdraw")
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    upi_id: Optional[str] = None


# ==================== Transaction Schemas ====================

class TransactionResponse(BaseModel):
    """Schema for transaction response"""
    id: int
    wallet_id: int
    transaction_type: TransactionType
    amount: float
    currency: str
    status: TransactionStatus
    payment_method: Optional[PaymentMethod]
    payment_gateway_id: Optional[str]
    campaign_id: Optional[int]
    escrow_id: Optional[int]
    payout_id: Optional[int]
    description: Optional[str]
    created_at: datetime
    completed_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


class TransactionListResponse(BaseModel):
    """Paginated transaction list"""
    transactions: List[TransactionResponse]
    total: int
    page: int
    page_size: int
    has_more: bool


# ==================== Escrow Schemas ====================

class EscrowCreate(BaseModel):
    """Schema for creating escrow"""
    campaign_id: int
    influencer_id: Optional[int] = None
    amount: float = Field(..., gt=0)
    auto_release_days: int = Field(default=7, ge=1, le=30)
    requires_manual_approval: bool = False


class EscrowUpdate(BaseModel):
    """Schema for updating escrow"""
    status: Optional[EscrowStatus] = None
    release_reason: Optional[str] = None
    refund_reason: Optional[str] = None


class EscrowResponse(BaseModel):
    """Schema for escrow response"""
    id: int
    campaign_id: int
    advertiser_id: int
    influencer_id: Optional[int]
    amount: float
    platform_fee: float
    influencer_amount: Optional[float]
    status: EscrowStatus
    auto_release_days: int
    requires_manual_approval: bool
    released_at: Optional[datetime]
    released_by: Optional[int]
    release_reason: Optional[str]
    refunded_at: Optional[datetime]
    refund_reason: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Payout Schemas ====================

class PayoutRequest(BaseModel):
    """Schema for payout request"""
    amount: float = Field(..., gt=0)
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    bank_name: Optional[str] = None
    account_holder_name: Optional[str] = None
    upi_id: Optional[str] = None
    
    @validator('upi_id', 'bank_account_number')
    def validate_payment_details(cls, v, values):
        # At least one payment method should be provided
        return v


class PayoutResponse(BaseModel):
    """Schema for payout response"""
    id: int
    influencer_id: int
    amount: float
    currency: str
    status: TransactionStatus
    bank_account_number: Optional[str]
    bank_ifsc: Optional[str]
    bank_name: Optional[str]
    account_holder_name: Optional[str]
    upi_id: Optional[str]
    payment_gateway: Optional[str]
    payout_gateway_id: Optional[str]
    initiated_at: Optional[datetime]
    completed_at: Optional[datetime]
    failed_at: Optional[datetime]
    failure_reason: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Invoice Schemas ====================

class InvoiceLineItem(BaseModel):
    """Line item in invoice"""
    description: str
    quantity: int = 1
    unit_price: float
    total: float


class InvoiceCreate(BaseModel):
    """Schema for creating invoice"""
    to_user_id: int
    campaign_id: Optional[int] = None
    transaction_id: Optional[int] = None
    subtotal: float = Field(..., gt=0)
    tax: float = Field(default=0.0, ge=0)
    discount: float = Field(default=0.0, ge=0)
    description: Optional[str] = None
    line_items: Optional[List[InvoiceLineItem]] = None


class InvoiceResponse(BaseModel):
    """Schema for invoice response"""
    id: int
    invoice_number: str
    invoice_date: datetime
    due_date: Optional[datetime]
    from_user_id: int
    to_user_id: int
    subtotal: float
    tax: float
    discount: float
    total: float
    currency: str
    campaign_id: Optional[int]
    transaction_id: Optional[int]
    description: Optional[str]
    is_paid: bool
    paid_at: Optional[datetime]
    pdf_url: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]
    
    model_config = ConfigDict(from_attributes=True)


# ==================== Platform Settings Schemas ====================

class PlatformSettingsResponse(BaseModel):
    """Schema for platform settings"""
    id: int
    platform_commission_rate: float
    min_commission: float
    min_deposit: float
    max_deposit: float
    min_withdrawal: float
    max_withdrawal: float
    default_escrow_hold_days: int
    auto_release_enabled: bool
    gst_rate: float
    tds_rate: float
    razorpay_enabled: bool
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class PlatformSettingsUpdate(BaseModel):
    """Schema for updating platform settings (admin only)"""
    platform_commission_rate: Optional[float] = Field(None, ge=0, le=100)
    min_commission: Optional[float] = Field(None, ge=0)
    min_deposit: Optional[float] = Field(None, ge=0)
    max_deposit: Optional[float] = Field(None, ge=0)
    min_withdrawal: Optional[float] = Field(None, ge=0)
    max_withdrawal: Optional[float] = Field(None, ge=0)
    default_escrow_hold_days: Optional[int] = Field(None, ge=1, le=90)
    auto_release_enabled: Optional[bool] = None
    gst_rate: Optional[float] = Field(None, ge=0, le=100)
    tds_rate: Optional[float] = Field(None, ge=0, le=100)


# ==================== Payment Statistics ====================

class WalletStatsResponse(BaseModel):
    """Wallet statistics for user"""
    total_balance: float
    available_balance: float
    escrow_balance: float
    pending_balance: float
    lifetime_earned: float
    lifetime_spent: float
    pending_payouts: float
    total_deposits: float
    total_withdrawals: float


class PaymentDashboardStats(BaseModel):
    """Payment dashboard statistics"""
    wallet_balance: float
    total_escrows: int
    active_escrows: int
    pending_payouts: int
    total_transactions: int
    monthly_earnings: float
    monthly_spending: float
