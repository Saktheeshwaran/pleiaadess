======================================================================
ADVANCED FEATURE TESTS
======================================================================

======================================================================
SETUP: CREATE INFLUENCER PROFILE
======================================================================
Profile Creation: 200
    Profile ID: 1
    Created for user: 7

======================================================================
TEST 1: INFLUENCER SEARCH
======================================================================
1a. Search All Influencers: 200
    Found 1 influencer(s)
    - ID: 1, Name: Test Influencer, IG: 50000
1b. Search Fashion Influencers: 200
    Found 1 fashion influencer(s)
1c. Search 10K+ Followers: 200
    Found 1 influencer(s) with 10K+ followers
1d. Get Profile (User ID 7): 200
    Name: Test Influencer
    Instagram: 50000 followers

======================================================================
TEST 2: AI RECOMMENDATIONS
======================================================================
2a. Get AI Options: 200
    Industries: [{'value': 'technology', 'label': 'Technology & Software'}, {'value': 'fashion', 'label': 'Fashion & Apparel'}, {'value': 'beauty', 'label': 'Beauty & Cosmetics'}, {'value': 'food', 'label': 'Food & Beverages'}, {'value': 'fitness', 'label': 'Fitness & Health'}]
    Budget Options: [{'value': 'low', 'label': '₹0 - ₹10,000'}, {'value': 'medium', 'label': '₹10,000 - ₹50,000'}, {'value': 'high', 'label': '₹50,000 - ₹2,00,000'}]
2b. AI Recommendations: 200
    Total Analyzed: 1
    Recommendations: 1
    - Score: 64.2, Name: None, IG: 50000
      Reasons: ['85,000 engaged followers']

======================================================================
TEST 3: KYC FLOW
======================================================================
3a. KYC Document Status: 200
    Is Verified: None
    Is Complete: None
3b. Get Documents: 200
    Documents: 0
3c. Get Social Accounts: 200
    Social Accounts: 2
    - instagram: @testinfluencer
    - youtube: @testinfluencer_yt
3d. Add Social Account: 400
    Response: {"detail":"You already have a youtube account linked"}
3e. Profile Completeness: 200
    Score: None%

======================================================================
TEST 4: BRAND INVITES INFLUENCER TO CAMPAIGN
======================================================================
4a. Created Campaign: ID 30
4b. Selected Influencer: Test Influencer (User ID: 7)
4c. Send Invitation: 200
    Result: Success
    Status: invited
4d. Influencer Campaigns: 200
    Total campaigns: 17
    >> Found invitation! Status: invited
4e. Accept Invitation: 200
    Result: Invitation accepted! The brand will be notified to make payment.
    Agreed Price: 25000.0

======================================================================
TEST 5: PROFILE MANAGEMENT
======================================================================
5a. Get My Profile: 200
    Bio: Fashion and lifestyle influencer passionate about ...
    Instagram: 50000 followers
    YouTube: 10000 subscribers
5b. Suggested Prices: 200
    Instagram Post: Rs. 18200.0
    YouTube Video: Rs. 12500.0
    TikTok Video: Rs. 3100.0

======================================================================
TEST SUMMARY
======================================================================
  SETUP: Influencer Profile Creation
  TEST 1: Influencer Search - with filters
  TEST 2: AI Recommendations - industry matching
  TEST 3: KYC Flow - documents, social accounts
  TEST 4: Brand Invitation - invite and accept
  TEST 5: Profile Management - profile and pricing
======================================================================
ALL TESTS COMPLETE
======================================================================
