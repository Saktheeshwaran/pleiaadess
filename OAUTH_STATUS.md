# Quick OAuth Enable Script
# This file shows you how to enable OAuth social login

## Current Status: ❌ OAuth Not Configured

Social media registration buttons are visible but not functional because OAuth credentials haven't been added yet.

## Why It's Not Working

The social login requires:
1. OAuth app registration with each provider (Google, Facebook, Twitter, LinkedIn)
2. Client ID and Client Secret from each provider
3. These credentials added to your `.env` file
4. Backend server restart

## Quick Fix Options

### Option 1: Enable OAuth (Recommended for Production)
Follow the complete setup guide in `OAUTH_SETUP_GUIDE.md` to enable social login.

**Time Required:** ~30 minutes (for all 4 providers)
**Benefit:** Users can sign up with their social accounts

### Option 2: Hide Social Buttons (Quick Fix)
If you don't want to set up OAuth right now, you can hide the social login buttons.

**To hide social buttons:**
1. Open `frontend/src/pages/Register.tsx`
2. Find the section with `<div className="v2-social-buttons">`
3. Comment it out or remove it
4. The registration page will only show email signup

### Option 3: Enable Just Google OAuth (Fastest)
Set up only Google OAuth (easiest and most popular).

**Steps:**
1. Go to https://console.cloud.google.com/
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add redirect URI: `http://localhost:8000/api/v1/auth/callback/google`
6. Copy Client ID and Client Secret
7. Add to `backend/.env`:
   ```
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_CLIENT_SECRET=your-client-secret
   OAUTH_REDIRECT_URI=http://localhost:8000/api/v1/auth/callback
   FRONTEND_URL=http://localhost:5173
   ```
8. Restart backend server
9. Update `frontend/src/pages/Register.tsx`:
   - Uncomment line: `window.location.href = ...`
   - Remove the alert message

**Time Required:** ~10 minutes
**Benefit:** Users can sign up with Google

## What Users See Now

When users click a social login button, they see:
```
[Provider] signup requires OAuth configuration.

To enable social login:
1. Set up [Provider] OAuth app
2. Add credentials to backend/.env file
3. Restart the backend server

See OAUTH_SETUP_GUIDE.md for detailed instructions.

For now, please use email signup.
```

## To Enable OAuth Later

When you're ready to enable OAuth:

1. **Set up OAuth apps** (see `OAUTH_SETUP_GUIDE.md`)
2. **Add credentials to `.env`**
3. **Update Register.tsx**:
   - Comment out the alert message
   - Uncomment the redirect line
4. **Restart backend**
5. **Test the flow**

## Current Workaround

Users can still register using:
- ✅ Email and password (fully functional)
- ❌ Social media (requires OAuth setup)

## Need Help?

See these files for more information:
- `OAUTH_SETUP_GUIDE.md` - Complete setup instructions
- `OAUTH_IMPLEMENTATION_SUMMARY.md` - What's been implemented
- `backend/.env.example` - Example configuration

---

**Bottom Line:** Social login infrastructure is ready, but needs OAuth credentials to work. Users can still register with email/password.
