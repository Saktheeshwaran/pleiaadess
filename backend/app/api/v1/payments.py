"""
Payment and wallet API endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, desc
from typing import List, Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.payment import (
    Wallet,
    Transaction,
    TransactionType,
    TransactionStatus,
    PaymentMethod,
    Escrow,
    EscrowStatus,
    Payout,
    Invoice,
    PlatformSettings
)
from app.models.campaign import Campaign
from app.schemas.payment import (
    WalletResponse,
    DepositRequest,
    WithdrawRequest,
    TransactionResponse,
    TransactionListResponse,
    EscrowCreate,
    EscrowUpdate,
    EscrowResponse,
    PayoutRequest,
    PayoutResponse,
    InvoiceCreate,
    InvoiceResponse,
    PlatformSettingsResponse,
    PlatformSettingsUpdate,
    WalletStatsResponse,
    PaymentDashboardStats
)

router = APIRouter()


# ==================== Wallet Management ====================

def get_or_create_wallet(user_id: int, db: Session) -> Wallet:
    """Get user's wallet or create if doesn't exist"""
    wallet = db.query(Wallet).filter(Wallet.user_id == user_id).first()
    if not wallet:
        wallet = Wallet(user_id=user_id)
        db.add(wallet)
        db.commit()
        db.refresh(wallet)
    return wallet


@router.get("/wallet", response_model=WalletResponse)
async def get_my_wallet(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's wallet"""
    wallet = get_or_create_wallet(current_user.id, db)
    return wallet


@router.post("/wallet/deposit")
async def deposit_to_wallet(
    deposit_data: DepositRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deposit money to wallet"""
    wallet = get_or_create_wallet(current_user.id, db)
    
    # Get platform settings for limits
    settings = db.query(PlatformSettings).first()
    if settings:
        if deposit_data.amount < settings.min_deposit:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Minimum deposit is ₹{settings.min_deposit}"
            )
        if deposit_data.amount > settings.max_deposit:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Maximum deposit is ₹{settings.max_deposit}"
            )
    
    # Create transaction
    transaction = Transaction(
        wallet_id=wallet.id,
        transaction_type=TransactionType.DEPOSIT,
        amount=deposit_data.amount,
        payment_method=deposit_data.payment_method,
        payment_gateway_id=deposit_data.payment_gateway_id,
        description=f"Wallet deposit via {deposit_data.payment_method}",
        status=TransactionStatus.PENDING
    )
    
    db.add(transaction)
    
    # If payment gateway ID provided, assume payment is verified
    if deposit_data.payment_gateway_id:
        transaction.status = TransactionStatus.COMPLETED
        transaction.completed_at = datetime.utcnow()
        
        # Update wallet balance
        wallet.balance += deposit_data.amount
        wallet.total_deposited += deposit_data.amount
    
    db.commit()
    db.refresh(transaction)
    
    return {
        "message": "Deposit initiated successfully",
        "transaction_id": transaction.id,
        "status": transaction.status,
        "payment_required": not deposit_data.payment_gateway_id
    }


@router.post("/wallet/withdraw")
async def withdraw_from_wallet(
    withdraw_data: WithdrawRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Withdraw money from wallet"""
    wallet = get_or_create_wallet(current_user.id, db)
    
    # Check sufficient balance
    if wallet.balance < withdraw_data.amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient balance"
        )
    
    # Get platform settings for limits
    settings = db.query(PlatformSettings).first()
    if settings:
        if withdraw_data.amount < settings.min_withdrawal:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Minimum withdrawal is ₹{settings.min_withdrawal}"
            )
        if withdraw_data.amount > settings.max_withdrawal:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Maximum withdrawal is ₹{settings.max_withdrawal}"
            )
    
    # Create withdrawal transaction
    transaction = Transaction(
        wallet_id=wallet.id,
        transaction_type=TransactionType.WITHDRAWAL,
        amount=withdraw_data.amount,
        payment_method=PaymentMethod.UPI if withdraw_data.upi_id else PaymentMethod.NET_BANKING,
        description=f"Wallet withdrawal",
        status=TransactionStatus.PROCESSING
    )
    
    db.add(transaction)
    
    # Deduct from balance
    wallet.balance -= withdraw_data.amount
    wallet.pending_balance += withdraw_data.amount
    
    db.commit()
    db.refresh(transaction)
    
    return {
        "message": "Withdrawal request submitted",
        "transaction_id": transaction.id,
        "status": "processing",
        "estimated_time": "2-3 business days"
    }


@router.get("/wallet/transactions", response_model=TransactionListResponse)
async def get_wallet_transactions(
    transaction_type: Optional[TransactionType] = Query(None),
    status_filter: Optional[TransactionStatus] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get wallet transaction history"""
    wallet = get_or_create_wallet(current_user.id, db)
    
    query = db.query(Transaction).filter(Transaction.wallet_id == wallet.id)
    
    if transaction_type:
        query = query.filter(Transaction.transaction_type == transaction_type)
    
    if status_filter:
        query = query.filter(Transaction.status == status_filter)
    
    total = query.count()
    
    skip = (page - 1) * page_size
    transactions = query.order_by(desc(Transaction.created_at)).offset(skip).limit(page_size).all()
    
    return TransactionListResponse(
        transactions=transactions,
        total=total,
        page=page,
        page_size=page_size,
        has_more=skip + page_size < total
    )


@router.get("/wallet/stats", response_model=WalletStatsResponse)
async def get_wallet_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get wallet statistics"""
    wallet = get_or_create_wallet(current_user.id, db)
    
    # Get pending payouts
    pending_payouts = db.query(Payout).filter(
        and_(
            Payout.influencer_id == current_user.id,
            Payout.status == TransactionStatus.PENDING
        )
    ).all()
    
    pending_payout_amount = sum([p.amount for p in pending_payouts])
    
    return WalletStatsResponse(
        total_balance=wallet.balance + wallet.escrow_balance + wallet.pending_balance,
        available_balance=wallet.balance,
        escrow_balance=wallet.escrow_balance,
        pending_balance=wallet.pending_balance,
        lifetime_earned=wallet.total_earned,
        lifetime_spent=wallet.total_spent,
        pending_payouts=pending_payout_amount,
        total_deposits=wallet.total_deposited,
        total_withdrawals=wallet.total_withdrawn
    )


# ==================== Escrow Management ====================

@router.post("/escrow", response_model=EscrowResponse)
async def create_escrow(
    escrow_data: EscrowCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create escrow for campaign payment"""
    if current_user.role != "advertiser":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only advertisers can create escrows"
        )
    
    # Verify campaign ownership
    campaign = db.query(Campaign).filter(Campaign.id == escrow_data.campaign_id).first()
    if not campaign or campaign.advertiser_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found"
        )
    
    # Get wallet and check balance
    wallet = get_or_create_wallet(current_user.id, db)
    if wallet.balance < escrow_data.amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient wallet balance"
        )
    
    # Calculate platform fee
    settings = db.query(PlatformSettings).first()
    platform_fee = 0
    if settings:
        commission = (escrow_data.amount * settings.platform_commission_rate) / 100
        platform_fee = max(commission, settings.min_commission)
    
    influencer_amount = escrow_data.amount - platform_fee
    
    # Create escrow
    escrow = Escrow(
        campaign_id=escrow_data.campaign_id,
        advertiser_id=current_user.id,
        influencer_id=escrow_data.influencer_id,
        amount=escrow_data.amount,
        platform_fee=platform_fee,
        influencer_amount=influencer_amount,
        auto_release_days=escrow_data.auto_release_days,
        requires_manual_approval=escrow_data.requires_manual_approval,
        status=EscrowStatus.FUNDED
    )
    
    db.add(escrow)
    
    # Deduct from wallet balance, add to escrow
    wallet.balance -= escrow_data.amount
    wallet.escrow_balance += escrow_data.amount
    wallet.total_spent += escrow_data.amount
    
    # Create transaction
    transaction = Transaction(
        wallet_id=wallet.id,
        transaction_type=TransactionType.ESCROW_HOLD,
        amount=escrow_data.amount,
        payment_method=PaymentMethod.WALLET,
        campaign_id=campaign.id,
        description=f"Escrow for campaign: {campaign.title}",
        status=TransactionStatus.COMPLETED,
        completed_at=datetime.utcnow()
    )
    
    db.add(transaction)
    escrow.transactions.append(transaction)
    
    db.commit()
    db.refresh(escrow)
    
    return escrow


@router.put("/escrow/{escrow_id}/release")
async def release_escrow(
    escrow_id: int,
    release_reason: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Release escrow to influencer"""
    escrow = db.query(Escrow).filter(Escrow.id == escrow_id).first()
    
    if not escrow:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Escrow not found"
        )
    
    # Check authorization
    if escrow.advertiser_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized"
        )
    
    if escrow.status != EscrowStatus.FUNDED and escrow.status != EscrowStatus.HELD:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Escrow cannot be released"
        )
    
    if not escrow.influencer_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No influencer assigned to escrow"
        )
    
    # Get wallets
    advertiser_wallet = get_or_create_wallet(escrow.advertiser_id, db)
    influencer_wallet = get_or_create_wallet(escrow.influencer_id, db)
    
    # Release escrow
    escrow.status = EscrowStatus.RELEASED
    escrow.released_at = datetime.utcnow()
    escrow.released_by = current_user.id
    escrow.release_reason = release_reason
    
    # Update wallets
    advertiser_wallet.escrow_balance -= escrow.amount
    influencer_wallet.balance += escrow.influencer_amount
    influencer_wallet.total_earned += escrow.influencer_amount
    
    # Create transactions
    release_transaction = Transaction(
        wallet_id=advertiser_wallet.id,
        transaction_type=TransactionType.ESCROW_RELEASE,
        amount=escrow.amount,
        payment_method=PaymentMethod.WALLET,
        escrow_id=escrow.id,
        campaign_id=escrow.campaign_id,
        description=f"Escrow released for campaign",
        status=TransactionStatus.COMPLETED,
        completed_at=datetime.utcnow()
    )
    
    payment_transaction = Transaction(
        wallet_id=influencer_wallet.id,
        transaction_type=TransactionType.PAYMENT,
        amount=escrow.influencer_amount,
        payment_method=PaymentMethod.WALLET,
        escrow_id=escrow.id,
        campaign_id=escrow.campaign_id,
        description=f"Payment received from escrow",
        status=TransactionStatus.COMPLETED,
        completed_at=datetime.utcnow()
    )
    
    db.add(release_transaction)
    db.add(payment_transaction)
    
    # Handle platform fee
    if escrow.platform_fee > 0:
        fee_transaction = Transaction(
            wallet_id=advertiser_wallet.id,
            transaction_type=TransactionType.FEE,
            amount=escrow.platform_fee,
            payment_method=PaymentMethod.WALLET,
            escrow_id=escrow.id,
            description=f"Platform commission",
            status=TransactionStatus.COMPLETED,
            completed_at=datetime.utcnow()
        )
        db.add(fee_transaction)
    
    db.commit()
    
    return {"message": "Escrow released successfully", "amount": escrow.influencer_amount}


@router.put("/escrow/{escrow_id}/refund")
async def refund_escrow(
    escrow_id: int,
    refund_reason: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Refund escrow to advertiser"""
    escrow = db.query(Escrow).filter(Escrow.id == escrow_id).first()
    
    if not escrow:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Escrow not found"
        )
    
    # Only advertiser or admin can refund
    if escrow.advertiser_id != current_user.id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized"
        )
    
    if escrow.status == EscrowStatus.RELEASED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot refund released escrow"
        )
    
    # Get wallet
    advertiser_wallet = get_or_create_wallet(escrow.advertiser_id, db)
    
    # Refund escrow
    escrow.status = EscrowStatus.REFUNDED
    escrow.refunded_at = datetime.utcnow()
    escrow.refund_reason = refund_reason
    
    # Update wallet
    advertiser_wallet.escrow_balance -= escrow.amount
    advertiser_wallet.balance += escrow.amount
    advertiser_wallet.total_spent -= escrow.amount
    
    # Create refund transaction
    refund_transaction = Transaction(
        wallet_id=advertiser_wallet.id,
        transaction_type=TransactionType.REFUND,
        amount=escrow.amount,
        payment_method=PaymentMethod.WALLET,
        escrow_id=escrow.id,
        campaign_id=escrow.campaign_id,
        description=f"Escrow refund: {refund_reason}",
        status=TransactionStatus.COMPLETED,
        completed_at=datetime.utcnow()
    )
    
    db.add(refund_transaction)
    db.commit()
    
    return {"message": "Escrow refunded successfully", "amount": escrow.amount}


@router.get("/escrows", response_model=List[EscrowResponse])
async def get_my_escrows(
    status_filter: Optional[EscrowStatus] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's escrows"""
    query = db.query(Escrow).filter(
        or_(
            Escrow.advertiser_id == current_user.id,
            Escrow.influencer_id == current_user.id
        )
    )
    
    if status_filter:
        query = query.filter(Escrow.status == status_filter)
    
    escrows = query.order_by(desc(Escrow.created_at)).all()
    return escrows


# ==================== Payout Management ====================

@router.post("/payout/request", response_model=PayoutResponse)
async def request_payout(
    payout_data: PayoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Request payout to bank/UPI"""
    if current_user.role != "influencer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only influencers can request payouts"
        )
    
    # Get wallet and check balance
    wallet = get_or_create_wallet(current_user.id, db)
    if wallet.balance < payout_data.amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient balance"
        )
    
    # Validate payment details
    if not payout_data.upi_id and not payout_data.bank_account_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Either UPI ID or bank account details required"
        )
    
    # Create payout
    payout = Payout(
        influencer_id=current_user.id,
        amount=payout_data.amount,
        bank_account_number=payout_data.bank_account_number,
        bank_ifsc=payout_data.bank_ifsc,
        bank_name=payout_data.bank_name,
        account_holder_name=payout_data.account_holder_name,
        upi_id=payout_data.upi_id,
        status=TransactionStatus.PENDING
    )
    
    db.add(payout)
    
    # Deduct from balance, add to pending
    wallet.balance -= payout_data.amount
    wallet.pending_balance += payout_data.amount
    
    # Create transaction
    transaction = Transaction(
        wallet_id=wallet.id,
        transaction_type=TransactionType.PAYOUT,
        amount=payout_data.amount,
        payment_method=PaymentMethod.UPI if payout_data.upi_id else PaymentMethod.NET_BANKING,
        description="Payout to bank/UPI",
        status=TransactionStatus.PENDING
    )
    
    db.add(transaction)
    payout.transactions.append(transaction)
    
    db.commit()
    db.refresh(payout)
    
    return payout


@router.get("/payouts", response_model=List[PayoutResponse])
async def get_my_payouts(
    status_filter: Optional[TransactionStatus] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get payout history"""
    query = db.query(Payout).filter(Payout.influencer_id == current_user.id)
    
    if status_filter:
        query = query.filter(Payout.status == status_filter)
    
    payouts = query.order_by(desc(Payout.created_at)).all()
    return payouts


# ==================== Dashboard Stats ====================

@router.get("/payment/dashboard", response_model=PaymentDashboardStats)
async def get_payment_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get payment dashboard statistics"""
    wallet = get_or_create_wallet(current_user.id, db)
    
    # Get escrows
    total_escrows = db.query(Escrow).filter(
        or_(
            Escrow.advertiser_id == current_user.id,
            Escrow.influencer_id == current_user.id
        )
    ).count()
    
    active_escrows = db.query(Escrow).filter(
        or_(
            Escrow.advertiser_id == current_user.id,
            Escrow.influencer_id == current_user.id
        ),
        Escrow.status.in_([EscrowStatus.FUNDED, EscrowStatus.HELD])
    ).count()
    
    # Get pending payouts
    pending_payouts = db.query(Payout).filter(
        Payout.influencer_id == current_user.id,
        Payout.status == TransactionStatus.PENDING
    ).count()
    
    # Get total transactions
    total_transactions = db.query(Transaction).filter(
        Transaction.wallet_id == wallet.id
    ).count()
    
    # Get monthly stats
    month_ago = datetime.utcnow() - timedelta(days=30)
    monthly_earnings = db.query(Transaction).filter(
        Transaction.wallet_id == wallet.id,
        Transaction.transaction_type.in_([TransactionType.PAYMENT, TransactionType.DEPOSIT]),
        Transaction.created_at >= month_ago,
        Transaction.status == TransactionStatus.COMPLETED
    ).all()
    
    monthly_spending = db.query(Transaction).filter(
        Transaction.wallet_id == wallet.id,
        Transaction.transaction_type.in_([TransactionType.ESCROW_HOLD, TransactionType.WITHDRAWAL]),
        Transaction.created_at >= month_ago,
        Transaction.status == TransactionStatus.COMPLETED
    ).all()
    
    return PaymentDashboardStats(
        wallet_balance=wallet.balance,
        total_escrows=total_escrows,
        active_escrows=active_escrows,
        pending_payouts=pending_payouts,
        total_transactions=total_transactions,
        monthly_earnings=sum([t.amount for t in monthly_earnings]),
        monthly_spending=sum([t.amount for t in monthly_spending])
    )
