# Complete Campaign Assignment Flow - Step-by-Step Guide

## Overview
This guide shows the complete flow from creating a campaign to assigning it to influencers and completing the campaign lifecycle.

---

## Prerequisites
- Brand/Advertiser account logged in
- At least one influencer registered in the system
- Campaign created and active

---

## Complete Flow: Campaign Assignment & Completion

### **Phase 1: Campaign Creation (Brand Side)**

#### Step 1: Login as Brand
1. Go to `http://localhost:5173/login`
2. Login with brand credentials
3. You'll be redirected to the Brand Dashboard

#### Step 2: Create a Campaign
1. Click **"Create Campaign"** button or navigate to `/create-campaign`
2. Fill in campaign details:
   - **Campaign Title**: e.g., "Summer Fashion Collection 2024"
   - **Description**: Campaign objectives and requirements
   - **Category**: Select from dropdown (Fashion, Tech, Lifestyle, etc.)
   - **Budget**: Enter total budget (e.g., ₹50,000)
   - **Start Date**: Select campaign start date
   - **End Date**: Select campaign end date

3. Select Target Platforms:
   - ☑ Instagram
   - ☑ YouTube
   - ☑ TikTok

4. Upload Media (Optional):
   - Campaign poster/banner
   - Product images
   - Brand assets

5. Review and click **"Launch Campaign"**
6. Campaign is now created with status: `ACTIVE`

---

### **Phase 2: Find & Invite Influencers**

#### Step 3: Search for Influencers
1. Navigate to **"Influencer Search"** (`/influencer-search`)
2. Use filters to find suitable influencers:
   - **Category**: Fashion, Tech, Lifestyle, etc.
   - **Followers**: Min/Max range
   - **Engagement Rate**: Minimum percentage
   - **Location**: City, State, Country
   - **Platform**: Instagram, YouTube, TikTok

3. Browse influencer profiles:
   - View profile details
   - Check follower count
   - Review engagement rates
   - See past campaign performance

#### Step 4: Invite Influencers to Campaign
1. Click on an influencer's profile
2. Click **"Invite to Campaign"** button
3. Select the campaign from dropdown
4. Add a personalized message (optional)
5. Click **"Send Invitation"**
6. Invitation status: `PENDING`

**Alternative Method - Smart Match:**
1. Navigate to **"Smart Match"** (`/smart-match`)
2. Select your campaign
3. AI suggests best-matched influencers
4. Review suggestions and send invitations

---

### **Phase 3: Influencer Response (Influencer Side)**

#### Step 5: Influencer Views Invitation
1. Influencer logs in to their account
2. Sees notification badge on **"Campaign Invitations"**
3. Navigates to **"Campaign Invitations"** (`/campaign-invitations`)
4. Views invitation details:
   - Campaign name
   - Brand name
   - Budget/Payment
   - Requirements
   - Timeline

#### Step 6: Influencer Accepts/Rejects
**Option A: Accept Invitation**
1. Click **"Accept"** button
2. Invitation status changes to: `ACCEPTED`
3. Campaign appears in **"My Campaigns"**

**Option B: Reject Invitation**
1. Click **"Reject"** button
2. Invitation status changes to: `REJECTED`
3. Brand is notified

---

### **Phase 4: Campaign Assignment (Brand Side)**

#### Step 7: Review Accepted Invitations
1. Brand navigates to campaign details
2. Views list of influencers who accepted
3. Reviews each influencer's profile

#### Step 8: Assign Campaign to Influencer
1. Click **"Assign Campaign"** button next to accepted influencer
2. Confirm assignment
3. Campaign status for this influencer: `ASSIGNED`
4. Influencer receives notification

---

### **Phase 5: Campaign Execution (Influencer Side)**

#### Step 9: Influencer Starts Work
1. Navigate to **"My Campaigns"** (`/my-campaigns`)
2. View assigned campaign details
3. Review requirements and deliverables
4. Create content according to brief

#### Step 10: Submit Deliverables
1. Click **"Submit Work"** on campaign card
2. Upload content:
   - Post screenshots
   - Video links
   - Analytics data
3. Add notes/comments
4. Click **"Submit for Review"**
5. Campaign status: `IN_REVIEW`

---

### **Phase 6: Review & Approval (Brand Side)**

#### Step 11: Brand Reviews Submission
1. Navigate to campaign details
2. View submitted deliverables
3. Check content quality
4. Review analytics/metrics

#### Step 12: Approve or Request Changes
**Option A: Approve**
1. Click **"Approve"** button
2. Campaign status: `COMPLETED`
3. Payment is processed

**Option B: Request Changes**
1. Click **"Request Changes"**
2. Add feedback/comments
3. Campaign status: `REVISION_REQUESTED`
4. Influencer makes changes and resubmits

---

### **Phase 7: Payment & Completion**

#### Step 13: Payment Processing
1. After approval, payment is automatically initiated
2. Platform commission is deducted (15%)
3. Influencer receives payment to wallet
4. Payment status: `COMPLETED`

#### Step 14: Review & Rating
**Brand Reviews Influencer:**
1. Navigate to campaign details
2. Click **"Rate Influencer"**
3. Give star rating (1-5)
4. Write review
5. Submit

**Influencer Reviews Brand:**
1. Navigate to completed campaign
2. Click **"Rate Brand"**
3. Give star rating (1-5)
4. Write review
5. Submit

---

## Campaign Status Flow

```
DRAFT → ACTIVE → ASSIGNED → IN_PROGRESS → IN_REVIEW → COMPLETED
                     ↓
                 REJECTED
                     ↓
              REVISION_REQUESTED
```

---

## Quick Reference: URLs

| Action | URL | Who |
|--------|-----|-----|
| Create Campaign | `/create-campaign` | Brand |
| Search Influencers | `/influencer-search` | Brand |
| Smart Match | `/smart-match` | Brand |
| View Invitations | `/campaign-invitations` | Influencer |
| My Campaigns | `/my-campaigns` | Both |
| Analytics | `/analytics` | Both |
| Dashboard | `/dashboard` | Both |

---

## API Endpoints Used

### Campaign Management
- `POST /api/v1/campaigns` - Create campaign
- `GET /api/v1/campaigns` - List campaigns
- `GET /api/v1/campaigns/{id}` - Get campaign details
- `PUT /api/v1/campaigns/{id}` - Update campaign

### Invitations
- `POST /api/v1/campaigns/{id}/invite` - Send invitation
- `GET /api/v1/campaigns/invitations` - List invitations
- `PUT /api/v1/campaigns/invitations/{id}/accept` - Accept invitation
- `PUT /api/v1/campaigns/invitations/{id}/reject` - Reject invitation

### Assignments
- `POST /api/v1/campaigns/{id}/assign` - Assign campaign
- `PUT /api/v1/campaigns/assignments/{id}/submit` - Submit work
- `PUT /api/v1/campaigns/assignments/{id}/approve` - Approve work
- `PUT /api/v1/campaigns/assignments/{id}/request-changes` - Request changes

---

## Testing the Complete Flow

### Test Scenario: Fashion Campaign

**Setup:**
1. Create brand account: `brand@test.com`
2. Create influencer account: `influencer@test.com`
3. Login as brand

**Execute:**
1. Create campaign: "Summer Fashion 2024"
2. Search for influencers with Fashion category
3. Invite influencer
4. Logout, login as influencer
5. Accept invitation
6. Logout, login as brand
7. Assign campaign to influencer
8. Logout, login as influencer
9. Submit deliverables
10. Logout, login as brand
11. Approve submission
12. Check payment status
13. Rate each other

---

## Troubleshooting

### Issue: Can't assign campaign
**Solution:** 
- Ensure influencer has accepted invitation
- Check campaign status is ACTIVE
- Verify you're logged in as brand

### Issue: Invitation not showing
**Solution:**
- Check influencer's email matches
- Verify invitation was sent successfully
- Refresh the invitations page

### Issue: Payment not processed
**Solution:**
- Ensure campaign is approved
- Check wallet balance
- Verify payment gateway configuration

---

## Database Tables Involved

1. **campaigns** - Campaign details
2. **campaign_invitations** - Invitation records
3. **campaign_assignments** - Assignment tracking
4. **users** - Brand and influencer accounts
5. **influencer_profiles** - Influencer details
6. **payments** - Payment transactions
7. **reviews** - Ratings and reviews

---

## Notes

- Platform commission: 15% of campaign budget
- Payment is held until approval
- Brands can invite multiple influencers
- Influencers can accept multiple campaigns
- All actions are tracked and logged
- Email notifications sent at each step

---

**This is the complete end-to-end flow for campaign assignment and completion in the Miai platform!**
