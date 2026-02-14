import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../services/api';

interface WalletData {
    balance: number;
    pending: number;
    total_earned: number;
    currency: string;
}

interface Transaction {
    id: number;
    type: string;
    amount: number;
    status: string;
    description: string;
    campaign_title?: string;
    created_at: string;
}

interface WithdrawalRequest {
    amount: number;
    method: string;
    account_details: string;
}

const Earnings = () => {
    const navigate = useNavigate();
    const [wallet, setWallet] = useState<WalletData>({
        balance: 0,
        pending: 0,
        total_earned: 0,
        currency: 'INR'
    });
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [withdrawData, setWithdrawData] = useState<WithdrawalRequest>({
        amount: 0,
        method: 'bank_transfer',
        account_details: ''
    });
    const [withdrawing, setWithdrawing] = useState(false);

    useEffect(() => {
        loadEarnings();
    }, []);

    const loadEarnings = async () => {
        try {
            setLoading(true);

            // Try to get wallet balance
            try {
                const walletResponse = await api.get('/wallet/balance');
                if (walletResponse) {
                    setWallet(walletResponse);
                }
            } catch (e) {
                // If wallet endpoint doesn't exist, calculate from campaigns
                try {
                    const campaignsResponse = await api.get('/my-campaigns');
                    const myCampaigns = Array.isArray(campaignsResponse) ? campaignsResponse : campaignsResponse.campaigns || [];

                    // Calculate earnings from completed campaigns
                    const completedEarnings = myCampaigns
                        .filter((c: any) => c.status === 'completed')
                        .reduce((sum: number, c: any) => sum + (c.agreed_price || 0), 0);

                    // Calculate pending from submitted/active campaigns
                    const pendingEarnings = myCampaigns
                        .filter((c: any) => ['submitted', 'active', 'accepted'].includes(c.status))
                        .reduce((sum: number, c: any) => sum + (c.agreed_price || 0), 0);

                    setWallet({
                        balance: completedEarnings,
                        pending: pendingEarnings,
                        total_earned: completedEarnings,
                        currency: 'INR'
                    });
                } catch {
                    // Fallback to mock data
                    setWallet({
                        balance: 0,
                        pending: 0,
                        total_earned: 0,
                        currency: 'INR'
                    });
                }
            }

            // Try to get transactions
            try {
                const txResponse = await api.get('/transactions');
                setTransactions(Array.isArray(txResponse) ? txResponse : txResponse.transactions || []);
            } catch (e) {
                // Create transactions from campaigns
                try {
                    const campaignsResponse = await api.get('/my-campaigns');
                    const myCampaigns = Array.isArray(campaignsResponse) ? campaignsResponse : campaignsResponse.campaigns || [];

                    const campaignTransactions = myCampaigns
                        .filter((c: any) => ['completed', 'submitted'].includes(c.status))
                        .map((c: any, index: number) => ({
                            id: index + 1,
                            type: 'credit',
                            amount: c.agreed_price || 0,
                            status: c.status === 'completed' ? 'completed' : 'pending',
                            description: `Campaign: ${c.campaign_title || `Campaign #${c.campaign_id}`}`,
                            campaign_title: c.campaign_title,
                            created_at: c.accepted_at || c.created_at
                        }));

                    setTransactions(campaignTransactions);
                } catch {
                    setTransactions([]);
                }
            }
        } catch (error) {
            console.error('Failed to load earnings', error);
            toast.error('Could not load earnings data');
        } finally {
            setLoading(false);
        }
    };

    const handleWithdraw = async () => {
        if (withdrawData.amount <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }
        if (withdrawData.amount > wallet.balance) {
            toast.error('Insufficient balance');
            return;
        }
        if (!withdrawData.account_details.trim()) {
            toast.error('Please enter account details');
            return;
        }

        setWithdrawing(true);
        try {
            await api.post('/wallet/withdraw', withdrawData);
            toast.success('Withdrawal request submitted!');
            setShowWithdrawModal(false);
            loadEarnings();
        } catch (error: any) {
            console.error('Withdrawal failed', error);
            toast.error(error.response?.data?.detail || 'Withdrawal failed');
        } finally {
            setWithdrawing(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(amount);
    };

    return (
        <div className="container" style={{ padding: '2rem 0' }}>
            {/* Header with Logo and Back Button */}
            <header style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '1rem 0',
                marginBottom: '1rem',
                borderBottom: '1px solid var(--border-color)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}
                    onClick={() => navigate('/')}>
                    <img src="/logo.png" alt="Pleiadess" style={{ height: '48px', width: 'auto' }} />
                    <span className="gradient-text" style={{ fontWeight: '700', fontSize: '1.25rem' }}>Pleiadess</span>
                </div>
                <button className="btn-back" onClick={() => navigate(-1)} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    background: 'var(--surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    color: 'var(--text-primary)'
                }}>
                    ← Back
                </button>
            </header>

            <div className="d-flex justify-content-between align-items-center mb-4">
                <h1 className="gradient-text">💰 Earnings Dashboard</h1>
                <button className="btn btn-outline" onClick={() => navigate('/dashboard')}>
                    Dashboard
                </button>
            </div>

            {loading ? (
                <div className="text-center p-5">
                    <div className="spinner"></div>
                    <p>Loading earnings...</p>
                </div>
            ) : (
                <>
                    {/* Wallet Cards */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                        gap: '1.5rem',
                        marginBottom: '2rem'
                    }}>
                        {/* Available Balance */}
                        <div style={{
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            padding: '1.5rem',
                            borderRadius: '16px',
                            color: 'white'
                        }}>
                            <div style={{ opacity: 0.9, marginBottom: '0.5rem' }}>💳 Available Balance</div>
                            <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                                {formatCurrency(wallet.balance)}
                            </div>
                            <button
                                className="btn"
                                style={{
                                    marginTop: '1rem',
                                    background: 'rgba(255,255,255,0.2)',
                                    color: 'white',
                                    border: 'none'
                                }}
                                onClick={() => setShowWithdrawModal(true)}
                            >
                                Withdraw 💸
                            </button>
                        </div>

                        {/* Pending */}
                        <div style={{
                            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                            padding: '1.5rem',
                            borderRadius: '16px',
                            color: 'white'
                        }}>
                            <div style={{ opacity: 0.9, marginBottom: '0.5rem' }}>⏳ Pending Approval</div>
                            <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                                {formatCurrency(wallet.pending)}
                            </div>
                            <div style={{ marginTop: '1rem', fontSize: '0.9rem', opacity: 0.9 }}>
                                From active campaigns
                            </div>
                        </div>

                        {/* Total Earned */}
                        <div style={{
                            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                            padding: '1.5rem',
                            borderRadius: '16px',
                            color: 'white'
                        }}>
                            <div style={{ opacity: 0.9, marginBottom: '0.5rem' }}>🏆 Total Earned</div>
                            <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                                {formatCurrency(wallet.total_earned)}
                            </div>
                            <div style={{ marginTop: '1rem', fontSize: '0.9rem', opacity: 0.9 }}>
                                All time earnings
                            </div>
                        </div>
                    </div>

                    {/* Platform Fee Info */}
                    <div style={{
                        background: 'var(--surface)',
                        padding: '1rem 1.5rem',
                        borderRadius: '12px',
                        border: '1px solid var(--border-color)',
                        marginBottom: '2rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem'
                    }}>
                        <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
                        <div>
                            <strong>Platform Fee:</strong> 15% is deducted from each campaign payment as service fee.
                            <span style={{ color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>
                                Example: ₹10,000 campaign → You receive ₹8,500
                            </span>
                        </div>
                    </div>

                    {/* Transactions */}
                    <div>
                        <h2 style={{ marginBottom: '1rem' }}>📜 Transaction History</h2>

                        {transactions.length === 0 ? (
                            <div className="text-center p-4" style={{
                                background: 'var(--surface)',
                                borderRadius: '12px',
                                border: '1px solid var(--border-color)'
                            }}>
                                <p>No transactions yet</p>
                            </div>
                        ) : (
                            <div style={{
                                background: 'var(--surface)',
                                borderRadius: '12px',
                                border: '1px solid var(--border-color)',
                                overflow: 'hidden'
                            }}>
                                {transactions.map((tx, index) => (
                                    <div key={tx.id} style={{
                                        padding: '1rem 1.5rem',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        borderBottom: index < transactions.length - 1 ? '1px solid var(--border-color)' : 'none'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                            <span style={{
                                                fontSize: '1.5rem',
                                                width: '40px',
                                                height: '40px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                borderRadius: '50%',
                                                background: tx.type === 'credit' ? '#e8f5e9' : '#ffebee'
                                            }}>
                                                {tx.type === 'credit' ? '📥' : '📤'}
                                            </span>
                                            <div>
                                                <div style={{ fontWeight: '500' }}>{tx.description}</div>
                                                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                                    {new Date(tx.created_at).toLocaleDateString('en-IN', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                        <div style={{ textAlign: 'right' }}>
                                            <div style={{
                                                fontWeight: '600',
                                                color: tx.amount >= 0 ? '#27ae60' : '#e74c3c'
                                            }}>
                                                {tx.amount >= 0 ? '+' : ''}{formatCurrency(Math.abs(tx.amount))}
                                            </div>
                                            <span style={{
                                                fontSize: '0.75rem',
                                                padding: '2px 8px',
                                                borderRadius: '4px',
                                                background: tx.status === 'completed' ? '#e8f5e9' : '#fff3e0',
                                                color: tx.status === 'completed' ? '#27ae60' : '#f39c12'
                                            }}>
                                                {tx.status}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Withdraw Modal */}
            {showWithdrawModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'var(--surface)',
                        padding: '2rem',
                        borderRadius: '16px',
                        width: '90%',
                        maxWidth: '450px'
                    }}>
                        <h2 style={{ marginTop: 0 }}>💸 Withdraw Funds</h2>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            Available: <strong>{formatCurrency(wallet.balance)}</strong>
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    Amount (₹) *
                                </label>
                                <input
                                    type="number"
                                    placeholder="Enter amount"
                                    value={withdrawData.amount || ''}
                                    onChange={e => setWithdrawData({ ...withdrawData, amount: parseInt(e.target.value) || 0 })}
                                    max={wallet.balance}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)',
                                        fontSize: '1.2rem'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    Payment Method *
                                </label>
                                <select
                                    value={withdrawData.method}
                                    onChange={e => setWithdrawData({ ...withdrawData, method: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)'
                                    }}
                                >
                                    <option value="bank_transfer">🏦 Bank Transfer (NEFT/IMPS)</option>
                                    <option value="upi">📱 UPI</option>
                                    <option value="paytm">💳 Paytm Wallet</option>
                                </select>
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                                    {withdrawData.method === 'upi' ? 'UPI ID *' :
                                        withdrawData.method === 'paytm' ? 'Paytm Number *' :
                                            'Account Number & IFSC *'}
                                </label>
                                <input
                                    type="text"
                                    placeholder={
                                        withdrawData.method === 'upi' ? 'yourname@upi' :
                                            withdrawData.method === 'paytm' ? '9876543210' :
                                                'A/C: 1234567890, IFSC: SBIN0001234'
                                    }
                                    value={withdrawData.account_details}
                                    onChange={e => setWithdrawData({ ...withdrawData, account_details: e.target.value })}
                                    style={{
                                        width: '100%',
                                        padding: '0.75rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-primary)',
                                        color: 'var(--text-primary)'
                                    }}
                                />
                            </div>

                            <div style={{
                                background: '#fff3cd',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                color: '#856404',
                                fontSize: '0.9rem'
                            }}>
                                ⚠️ Withdrawals are processed within 2-3 business days
                            </div>
                        </div>

                        <div className="d-flex gap-2 mt-4">
                            <button
                                className="btn btn-outline"
                                onClick={() => setShowWithdrawModal(false)}
                                disabled={withdrawing}
                                style={{ flex: 1 }}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn btn-primary"
                                onClick={handleWithdraw}
                                disabled={withdrawing}
                                style={{ flex: 1 }}
                            >
                                {withdrawing ? 'Processing...' : 'Withdraw'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Earnings;
