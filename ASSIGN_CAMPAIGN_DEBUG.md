# Assign to Campaign - Debugging Guide

**Issue:** "Assign to Campaign" modal not showing active campaigns  
**Fix Applied:** Updated campaign loading logic with better error handling  
**Status:** Ready for testing

---

## What Was Fixed

### 1. API Response Handling
**Before:**
```tsx
const response = await api.get('/campaigns');
const openCampaigns = response.data.campaigns?.filter(...)  // Wrong path!
```

**After:**
```tsx
const response = await api.get('/campaigns');
const allCampaigns = response.campaigns || response.data?.campaigns || [];
// Try both paths to handle different response structures
```

### 2. Added Console Logging
Now logs:
- Full API response
- Extracted campaigns array
- Number of campaigns loaded

### 3. Removed Status Filtering
**Before:** Only showed 'open' or 'draft' campaigns  
**After:** Shows all brand's campaigns (they should be able to assign to any)

---

## How to Test

### Step 1: Check Browser Console
1. Open browser DevTools (F12)
2. Go to Console tab
3. Navigate to Influencer Search page
4. Look for these logs:
   ```
   Campaigns API response: {...}
   All campaigns: [...]
   Campaigns set: X
   ```

### Step 2: Test the Feature
1. Go to **Influencer Search** (`/influencer-search`)
2. Search for influencers
3. Click **"🎯 Assign to Campaign"** on any influencer
4. Modal should open showing your campaigns

### Step 3: Verify Campaigns Show
**Expected behavior:**
- ✅ Modal opens
- ✅ Shows all your campaigns
- ✅ Each campaign shows: title, description, budget, platforms, status
- ✅ Can click to select a campaign

**If no campaigns show:**
- Check console for logs
- Check if you have created any campaigns
- Check for API errors in Network tab

---

## Troubleshooting

### Problem: Modal shows "No active campaigns found"

**Solution 1: Create a campaign first**
1. Go to Dashboard
2. Click "Create Campaign"
3. Fill in all required fields
4. Create campaign (can save as draft)
5. Go back to Influencer Search
6. Try assigning again

**Solution 2: Check console logs**
```
Open DevTools → Console tab
Look for:
- "Campaigns API response" - should show data
- "All campaigns" - should show array
- "Campaigns set" - should show count > 0
```

**Solution 3: Check Network tab**
```
Open DevTools → Network tab
Filter: XHR
Look for: GET /api/v1/campaigns
Check:
- Status: Should be 200
- Response: Should have "campaigns" array
```

### Problem: "Failed to load campaigns" error

**Possible causes:**
1. **Not logged in** - Check if token exists in localStorage
2. **Backend not running** - Check if API is accessible
3. **Wrong user role** - Must be logged in as brand/advertiser

**Check:**
```javascript
// In browser console
localStorage.getItem('access_token')  // Should return token
localStorage.getItem('user')  // Should show user data
```

### Problem: API returns empty campaigns array

**Reasons:**
1. **No campaigns created** - Create at least one campaign
2. **Different brand account** - Campaigns are per user
3. **Database issue** - Check backend logs

**Verify:**
```sql
-- Check in database
SELECT * FROM campaigns WHERE advertiser_id = YOUR_USER_ID;
```

---

## API Endpoint Details

### GET /api/v1/campaigns

**For Brand Users:**
- Returns only campaigns created by that brand
- Includes all statuses (draft, open, closed, etc.)
- Response structure:
```json
{
  "campaigns": [...],
  "total": 5,
  "page": 1,
  "page_size": 20,
  "has_more": false
}
```

### POST /api/v1/campaigns/{campaign_id}/invite/{influencer_id}

**Purpose:** Invite influencer to campaign

**Requirements:**
- Must be campaign owner
- Influencer must exist and have influencer role
- Can't invite to same campaign twice

**Success Response:**
```json
{
  "message": "Influencer invited successfully",
  "invitation": {...}
}
```

---

## Expected Workflow

### Complete Flow:
1. **Brand logs in** → Dashboard
2. **Creates campaign** → Save as draft or publish
3. **Goes to Find Influencers** → Search page
4. **Searches/filters** → Finds matching influencers
5. **Clicks "Assign to Campaign"** → Modal opens
6. **Sees their campaigns** → All campaigns listed
7. **Clicks a campaign** → Invitation sent
8. **Gets success message** → "Influencer invited!"
9. **Modal closes** → Can assign more influencers

### Influencer Side:
1. **Influencer logs in** → Dashboard
2. **Goes to Campaign Invitations** → See all invites
3. **Reviews invitation** → See campaign details
4. **Accepts/Rejects** → Joins campaign or declines

---

## Debug Checklist

- [ ] Backend server running (port 8000)
- [ ] Frontend server running (port 5173)
- [ ] Logged in as brand/advertiser user
- [ ] At least one campaign created
- [ ] Browser console shows no errors
- [ ] Network tab shows successful API call
- [ ] Console logs show campaigns being loaded
- [ ] Modal opens when clicking "Assign to Campaign"
- [ ] Campaigns list is visible in modal

---

## Console Commands for Testing

### Check if user is brand:
```javascript
JSON.parse(localStorage.getItem('user')).role
// Should return: "advertiser"
```

### Check campaigns manually:
```javascript
// Open console and run:
const response = await fetch('http://localhost:8000/api/v1/campaigns', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('access_token')
  }
});
const data = await response.json();
console.log('Campaigns:', data);
```

### Force reload campaigns:
```javascript
// Refresh the page or click a different page and come back
window.location.reload();
```

---

## Files Modified

1. **frontend/src/pages/InfluencerSearch.tsx**
   - Updated `loadCampaigns()` function
   - Added console.log statements
   - Fixed response data path
   - Removed status filtering
   - Added error toast

---

**Status:** ✅ Fix applied - Please test and check console logs!

**Next Steps:**
1. Open Influencer Search page
2. Open browser console (F12)
3. Click "Assign to Campaign" on any influencer
4. Check console logs and let me know what you see
