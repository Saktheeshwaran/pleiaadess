# Miai Platform - End-to-End Campaign Flow Playbook

## Overview
This document describes the complete end-to-end flow from campaign creation by an advertiser to payment release to an influencer.

---

## Prerequisites
- Backend running at: `http://localhost:8000`
- Frontend running at: `http://localhost:5174`
- Test users created:
  - **Advertiser**: brand@antigravity.com / BrandPassword123!
  - **Influencer**: test@antigravity.com / Password123!

---

## PHASE 1: Campaign Creation (Advertiser)

### Step 1.1: Advertiser Login
1. Navigate to `http://localhost:5174`
2. Click **Login** button
3. Enter credentials:
   - Email: `brand@antigravity.com`
   - Password: `BrandPassword123!`
4. Click **Sign In**
5. **Expected**: Redirected to Dashboard with "💼 Brand Actions" panel

### Step 1.2: Create Campaign
1. From Dashboard, click **➕ Create Campaign**
2. Fill in campaign details:
   - **Title**: "Holiday Tech Review Campaign"
   - **Description**: "We are looking for tech influencers to review our new smart home products for the holiday season. Minimum content requirements include 1 YouTube video and 1 Instagram post."
   - **Category**: Technology
   - **Budget**: ₹25,000
   - **Start Date**: (Select tomorrow's date)
   - **End Date**: (Select 30 days from now)
3. Click **Create Campaign** / **Submit**
4. **Expected**: Campaign created with status "Draft"

### Step 1.3: Publish Campaign
1. Navigate to **Manage Campaigns** (or campaign detail page)
2. Find the created campaign
3. Click **Publish** button
4. **Expected**: Campaign status changes to "Active" or "Open"
5. Campaign is now visible to influencers

---

## PHASE 2: Influencer Application

### Step 2.1: Influencer Login
1. Logout from advertiser account
2. Click **Login** button
3. Enter credentials:
   - Email: `test@antigravity.com`
   - Password: `Password123!`
4. Click **Sign In**
5. **Expected**: Redirected to Influencer Dashboard with "🎨 Influencer Actions" panel

### Step 2.2: Browse Opportunities
1. From Dashboard, click **🔍 Browse Opportunities**
2. **Expected**: See list of published campaigns including "Holiday Tech Review Campaign"
3. Review campaign details:
   - Title, Description, Budget
   - Campaign duration
   - Category

### Step 2.3: Apply to Campaign
1. Click on campaign card or **Apply Now** button
2. Fill in application form:
   - **Application Message**: "Hi! I have a tech-focused YouTube channel with 50K subscribers. I'd love to review your smart home products. Here's my portfolio: [link]"
   - **Proposed Price**: ₹20,000
   - **Proposed Content**: "1 YouTube Video (10+ minutes) + 1 Instagram Reel"
3. Click **Submit Application**
4. **Expected**: Application submitted successfully

### Step 2.4: Check Application Status
1. Navigate to **📋 My Campaigns**
2. **Expected**: See the campaign with status "Applied" or "Pending"
3. Wait for advertiser approval

---

## PHASE 3: Advertiser Accepts Influencer

### Step 3.1: Advertiser Reviews Applications
1. Login as advertiser: `brand@antigravity.com`
2. Navigate to **Manage Campaigns**
3. Click on "Holiday Tech Review Campaign"
4. Click **View Applicants** or navigate to applicants section
5. **Expected**: See list of influencer applications

### Step 3.2: Accept Influencer
1. Review influencer's application details
2. Click **Accept** button next to the influencer
3. **Expected**: 
   - Influencer status changes to "Accepted"
   - Payment requirement triggered

---

## PHASE 4: Brand Makes Payment (Escrow)

### Step 4.1: Make Payment
1. In the campaign management area, find the accepted influencer
2. Click **Make Payment** or **Pay Now**
3. Review payment details:
   - Amount: ₹20,000 (agreed price)
   - Payment held in escrow
4. Confirm payment
5. **Expected**:
   - Payment status: "Paid" (held in escrow)
   - Influencer status changes to "Active"
   - Influencer can now start creating content

---

## PHASE 5: Influencer Submits Proof

### Step 5.1: Influencer Creates Content
1. Login as influencer: `test@antigravity.com`
2. Navigate to **📋 My Campaigns**
3. Find the campaign with status "Active"

### Step 5.2: Submit Posting Proof
1. Click on the active campaign
2. Click **Submit Proof** or **Upload Proof**
3. Fill in proof details:
   - **Platform**: YouTube / Instagram / Twitter
   - **Post URL**: Link to the published content
   - **Caption**: Content of the post
   - **Metrics**: Views, Likes, Comments, Shares
   - **Screenshot** (optional): Upload screenshot of the post
4. Click **Submit**
5. **Expected**:
   - Proof submitted successfully
   - Campaign status changes to "Submitted"

---

## PHASE 6: Brand Verifies & Releases Payment

### Step 6.1: Verify Proof
1. Login as advertiser: `brand@antigravity.com`
2. Navigate to campaign details
3. Find the submitted proof
4. Review the content:
   - Check post URL
   - Verify content matches requirements
   - Review engagement metrics
5. Click **Verify** or **Approve**
6. **Expected**: Proof marked as verified

### Step 6.2: Release Payment
1. Click **Release Payment**
2. Confirm payment release
3. **Expected**:
   - Payment released to influencer
   - Payment status: "Released"
   - Influencer status: "Completed"

---

## PHASE 7: Campaign Completion

### Final State
1. **Campaign Status**: Completed
2. **Influencer Status**: Completed
3. **Payment Status**: Released
4. **Influencer Earnings**: ₹20,000 credited

### Verification (Influencer)
1. Login as influencer
2. Navigate to **💰 Earnings**
3. **Expected**: See ₹20,000 credited from the campaign

---

## API Endpoints Reference

| Step | Method | Endpoint | Description |
|------|--------|----------|-------------|
| Login | POST | `/api/v1/auth/login` | Authenticate user |
| Create Campaign | POST | `/api/v1/campaigns` | Create new campaign |
| Publish Campaign | POST | `/api/v1/campaigns/{id}/publish` | Make campaign public |
| Apply to Campaign | POST | `/api/v1/campaigns/{id}/apply` | Influencer applies |
| Accept Influencer | PUT | `/api/v1/campaigns/{id}/applicants/{influencer_id}/accept` | Brand accepts |
| Make Payment | POST | `/api/v1/campaigns/{id}/influencer/{influencer_id}/pay` | Payment to escrow |
| Submit Proof | POST | `/api/v1/campaigns/{id}/proof` | Influencer submits proof |
| Verify Proof | PUT | `/api/v1/proofs/{proof_id}/verify` | Brand verifies |
| Release Payment | POST | `/api/v1/campaigns/{id}/influencer/{influencer_id}/release-payment` | Release to influencer |

---

## Status Flow Diagram

```
CAMPAIGN STATUSES:
Draft → Active/Open → In Progress → Completed

INFLUENCER CAMPAIGN STATUSES:
Applied → Accepted → Active → Submitted → Completed
    ↓
 Rejected

PAYMENT STATUSES:
Pending → Paid (Escrow) → Released
```

---

## Test Script

Run the automated E2E test:
```bash
cd backend
.\venv\Scripts\Activate.ps1
python test_e2e_debug.py
```

**Expected Output**:
```
1. Login... [PASS]
2. Create Campaign... [PASS] Campaign ID: XX
3. Publish Campaign... [PASS]
4. Get Influencer ID... [PASS]
5. Apply to Campaign... [PASS]
6. Brand Accept Influencer... [PASS]
7. Check status after accept... Current status: accepted
8. Brand Make Payment... [PASS]
9. Submit Proof... [PASS] Proof ID: X
10. Verify Proof... [PASS]
11. Release Payment... [PASS]
12. Final Status... Status: completed, Payment: released

*** ALL STEPS PASSED ***
```

---

## Troubleshooting

### Common Issues:

1. **"Campaign not accepting applications"**
   - Campaign must be published first
   - Use `/campaigns/{id}/publish` endpoint

2. **"Cannot accept invitation with status: applied"**
   - For APPLICATION flow, brand acceptance directly sets status to ACCEPTED
   - Influencer doesn't need to accept again

3. **"Must be accepted or active to submit proof"**
   - Ensure brand has accepted the influencer
   - Ensure brand has made payment (moves to ACTIVE)

4. **"No payment to release"**
   - Brand must make payment first (escrow)
   - Payment status must be "paid"

---

*Document generated: December 25, 2024*
*Platform: Miai Influencer Connect*
