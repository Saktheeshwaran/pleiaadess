# Campaign Creation and Influencer Assignment Test Guide

**Test Date:** December 21, 2025
**Test Objective:** Create a complete campaign and assign it to an influencer for review

---

## Prerequisites

1. **Backend and Frontend running:**
   - Backend: http://localhost:8000
   - Frontend: http://localhost:5173

2. **Test Accounts:**
   - **Brand:** brand@antigravity.com / BrandPassword123!
   - **Influencer:** influencer@antigravity.com / InfluencerPassword123!

---

## Part 1: Create Campaign as Brand User

### Step 1: Login as Brand
1. Navigate to http://localhost:5173/login
2. Login with:
   - Email: `brand@antigravity.com`
   - Password: `BrandPassword123!`
3. Verify you see the Brand Dashboard

### Step 2: Navigate to Create Campaign
1. Click **"Create Campaign"** button
2. Verify you're at http://localhost:5173/create-campaign
3. Confirm you see the 5-step progress bar (Details, Platforms, Media, Budget, Review)

### Step 3: Fill Campaign Details
1. **Campaign Title:** "Summer Fashion Collection 2025"
2. **Description:** 
   ```
   We are launching our new summer collection and need influencers to create engaging content showcasing our vibrant designs. 
   Target audience: Young adults aged 18-30 interested in fashion and lifestyle.
   ```
3. **Category:** Click on **"Fashion & Beauty"** (👗 icon)
4. **Campaign Requirements** (Optional):
   ```
   - Minimum 10K followers on Instagram
   - Create 2 Instagram posts + 3 stories
   - Include product tags and brand mentions
   - Use hashtags: #SummerFashion2025 #StyleGoals
   ```
5. Click **"Next →"** button
6. ✅ **Verify:** You should move to Step 2 (Platforms)

### Step 4: Select Platforms
1. Click on **Instagram** platform card (📸)
2. Click on **YouTube** platform card (🎬)
3. Verify both platforms show a checkmark
4. ✅ **Verify:** Selected count shows "2 platform(s)"
5. Click **"Next →"** button
6. ✅ **Verify:** You should move to Step 3 (Media)

### Step 5: Upload Media (Optional)
1. You can upload:
   - Campaign Poster (optional)
   - Campaign Video (max 1 minute - optional)
   - Brand Logo (optional)
2. For this test, you can **skip uploads**
3. Fill in Brand Information:
   - **Brand Name:** "StyleHub Fashion"
   - **Website:** "https://stylehub.example.com"
   - **Product Name:** "Summer Collection 2025"
   - **Call-to-Action:** "Shop Now"
   - **Hashtags:** "#StyleHub #SummerFashion"
   - **Mentions:** "@stylehub @summercollection"
4. Click **"Next →"** button
5. ✅ **Verify:** You should move to Step 4 (Budget)

### Step 6: Set Budget
1. **Total Campaign Budget:** `50000` (₹50,000)
2. **Number of Influencers:** `1` (default)
3. ✅ **Verify Payment Breakdown shows:**
   - Campaign Budget: ₹50,000
   - Platform Fee (10%): ₹5,000
   - Influencer Receives: ₹45,000
4. **Application Deadline** (Optional): Set a date 15 days from now
5. ✅ **Verify:** "Make campaign public" checkbox is checked
6. Click **"Next →"** button
7. ✅ **Verify:** You should move to Step 5 (Review)

### Step 7: Review and Launch
1. Review all campaign details:
   - ✅ Campaign title and description
   - ✅ Selected platforms (Instagram, YouTube)
   - ✅ Budget: ₹50,000
   - ✅ Category: Fashion & Beauty
2. Click **"🚀 Launch Campaign"** button
3. ✅ **Expected:** Success toast message: "Campaign created successfully!"
4. ✅ **Expected:** Redirect to Dashboard
5. ✅ **Expected:** New campaign appears in your campaigns list

### Step 8: Verify Campaign Creation
1. Navigate to http://localhost:5173/dashboard
2. Check if "Active Campaigns" count increased
3. Note the Campaign ID from the success message

---

## Part 2: View Campaign as Influencer

### Step 9: Logout and Login as Influencer
1. Click **"Logout"** button
2. Login with:
   - Email: `influencer@antigravity.com`
   - Password: `InfluencerPassword123!`
3. Verify you see the Influencer Dashboard

### Step 10: Find and View Campaign
1. Navigate to **"Find Campaigns"** or browse campaigns
2. Look for "Summer Fashion Collection 2025"
3. Click on the campaign to view details
4. ✅ **Verify Campaign Details:**
   - Title: "Summer Fashion Collection 2025"
   - Budget: ₹50,000
   - Platforms: Instagram, YouTube
   - Category: Fashion & Beauty
   - Status: Open for applications

### Step 11: Apply to Campaign
1. Click **"Apply to Campaign"** button
2. Fill in application form:
   - **Why you're interested:** 
     ```
     I specialize in fashion content and have a highly engaged audience of 50K followers. 
     I can create authentic content that resonates with your target demographic.
     ```
   - **Proposed Content Plan:**
     ```
     - 2 Instagram feed posts showcasing outfits
     - 3 Instagram stories with product links
     - Behind-the-scenes styling video
     ```
   - **Proposed Price:** `45000` (matching the budget)
3. Click **"Submit Application"** button
4. ✅ **Expected:** Success message: "Application submitted successfully!"
5. ✅ **Expected:** Campaign status changes to "Applied"

---

## Part 3: Review Application as Brand

### Step 12: Switch Back to Brand Account
1. Logout from influencer account
2. Login as brand user again
3. Navigate to Dashboard

### Step 13: View Campaign Applicants
1. Find the "Summer Fashion Collection 2025" campaign
2. Click on it to view details
3. Click **"View Applicants"** or similar button
4. ✅ **Verify:** You see the influencer application
5. ✅ **Verify Application shows:**
   - Influencer name and profile
   - Application message
   - Proposed content plan
   - Proposed price

### Step 14: Accept or Reject Influencer
1. Review the application
2. Click **"Accept"** button
3. ✅ **Expected:** Success message: "Influencer accepted!"
4. ✅ **Expected:** influencer status changes to "Accepted"

---

## Part 4: Verify Assignment (Influencer View)

### Step 15: Check Assignment as Influencer
1. Logout and login as influencer again
2. Navigate to **"My Campaigns"**
3. ✅ **Verify:** "Summer Fashion Collection 2025" appears
4. ✅ **Verify:** Status shows "Accepted" or "Active"
5. ✅ **Verify:** Can see campaign requirements and next steps

---

## Expected Results Summary

### ✅ Campaign Creation
- [  ] Campaign created with all details
- [  ] Campaign ID generated (format: MIAI-XXXXX-XXXX)
- [  ] Campaign visible in brand dashboard
- [  ] Campaign listed in public campaigns for influencers

### ✅ Application Process
- [  ] Influencer can view campaign details
- [  ] Influencer can apply with message and proposal
- [  ] Application appears in brand's view

### ✅ Acceptance Flow
- [  ] Brand can view applicants
- [  ] Brand can accept/reject applications
- [  ] Influencer receives update on acceptance

### ✅ Assignment Confirmation
- [  ] Campaign appears in influencer's "My Campaigns"
- [  ] Status correctly reflects "Accepted"
- [  ] Both parties can see campaign details

---

## Troubleshooting

### Campaign Not Created
- Check browser console for errors (F12)
- Verify all required fields are filled
- Check minimum budget requirement (₹1,000)
- Ensure title is at least 5 characters
- Ensure description is at least 20 characters

### Application Not Showing
- Verify campaign is set to "public"
- Check campaign status is "OPEN"
- Ensure logged in as influencer role

### Can't Accept Influencer
- Verify logged in as campaign owner
- Check influencer application status
- Verify campaign has capacity for more influencers

---

## API Testing (Alternative)

If UI testing fails, you can test via API:

### Create Campaign (as Brand)
```bash
curl -X POST http://localhost:8000/api/v1/campaigns \
  -H "Authorization: Bearer YOUR_BRAND_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Summer Fashion Collection 2025",
    "description": "Launch campaign for summer collection",
    "budget": 50000,
    "preferred_platforms": "instagram,youtube",
    "category": "fashion",
    "is_public": true,
    "max_influencers": 1
  }'
```

### List Campaigns (as Influencer)
```bash
curl -X GET http://localhost:8000/api/v1/campaigns \
  -H "Authorization: Bearer YOUR_INFLUENCER_TOKEN"
```

### Apply to Campaign
```bash
curl -X POST http://localhost:8000/api/v1/campaigns/{campaign_id}/apply \
  -H "Authorization: Bearer YOUR_INFLUENCER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "application_message": "I would love to work with you!",
    "proposed_content": "2 posts + 3 stories",
    "proposed_price": 45000
  }'
```

---

**End of Test Guide**
