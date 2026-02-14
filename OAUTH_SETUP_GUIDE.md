# OAuth 2.0 Social Authentication Setup Guide

## Overview
This guide will help you set up social authentication (Google, Facebook, Twitter, LinkedIn) for the Miai Influencer Connect platform.

## Prerequisites
- Backend server running on `http://localhost:8000`
- Frontend running on `http://localhost:5173`
- Access to developer consoles for each OAuth provider

---

## 1. Google OAuth Setup

### Step 1: Create a Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google+ API**

### Step 2: Create OAuth 2.0 Credentials
1. Navigate to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Select **Web application**
4. Add authorized redirect URIs:
   - `http://localhost:8000/api/v1/auth/callback/google`
   - `http://localhost:5173/auth/callback` (for frontend)
5. Copy the **Client ID** and **Client Secret**

### Step 3: Update .env File
```bash
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

---

## 2. Facebook OAuth Setup

### Step 1: Create a Facebook App
1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Click **My Apps** > **Create App**
3. Select **Consumer** as app type
4. Fill in app details and create

### Step 2: Configure Facebook Login
1. In your app dashboard, go to **Products** > **Facebook Login** > **Settings**
2. Add **Valid OAuth Redirect URIs**:
   - `http://localhost:8000/api/v1/auth/callback/facebook`
   - `http://localhost:5173/auth/callback`
3. Save changes

### Step 3: Get App Credentials
1. Go to **Settings** > **Basic**
2. Copy **App ID** and **App Secret**

### Step 4: Update .env File
```bash
FACEBOOK_CLIENT_ID=your-facebook-app-id
FACEBOOK_CLIENT_SECRET=your-facebook-app-secret
```

---

## 3. Twitter OAuth 2.0 Setup

### Step 1: Create a Twitter App
1. Go to [Twitter Developer Portal](https://developer.twitter.com/en/portal/dashboard)
2. Create a new project and app
3. Navigate to your app's settings

### Step 2: Enable OAuth 2.0
1. Go to **User authentication settings**
2. Enable **OAuth 2.0**
3. Set **Type of App** to **Web App**
4. Add **Callback URI**:
   - `http://localhost:8000/api/v1/auth/callback/twitter`
5. Copy **Client ID** and **Client Secret**

### Step 3: Update .env File
```bash
TWITTER_CLIENT_ID=your-twitter-client-id
TWITTER_CLIENT_SECRET=your-twitter-client-secret
```

---

## 4. LinkedIn OAuth Setup

### Step 1: Create a LinkedIn App
1. Go to [LinkedIn Developers](https://www.linkedin.com/developers/apps)
2. Click **Create app**
3. Fill in required information

### Step 2: Configure OAuth Settings
1. Go to **Auth** tab
2. Add **Authorized redirect URLs**:
   - `http://localhost:8000/api/v1/auth/callback/linkedin`
3. Request access to **Sign In with LinkedIn** product
4. Copy **Client ID** and **Client Secret**

### Step 3: Update .env File
```bash
LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
```

---

## 5. Backend Configuration

### Install Required Dependencies
```bash
cd backend
pip install authlib itsdangerous email-validator
```

### Update .env File
Copy all OAuth credentials to your `.env` file:
```bash
# OAuth 2.0 Providers
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret

FACEBOOK_CLIENT_ID=your-facebook-app-id
FACEBOOK_CLIENT_SECRET=your-facebook-app-secret

TWITTER_CLIENT_ID=your-twitter-client-id
TWITTER_CLIENT_SECRET=your-twitter-client-secret

LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret

OAUTH_REDIRECT_URI=http://localhost:8000/api/v1/auth/callback
FRONTEND_URL=http://localhost:5173
```

### Run Database Migration
```bash
# Create migration for OAuth fields
alembic revision --autogenerate -m "Add OAuth fields to User model"
alembic upgrade head
```

---

## 6. Testing OAuth Flow

### Test Each Provider
1. Navigate to `http://localhost:5173/register`
2. Select your role (Creator or Brand)
3. Click on a social login button (e.g., "Continue with Google")
4. You should be redirected to the provider's login page
5. After authentication, you'll be redirected back to the dashboard

### Expected Flow
```
User clicks "Continue with Google"
  ↓
Frontend redirects to: http://localhost:8000/api/v1/auth/oauth/google?role=influencer
  ↓
Backend redirects to: Google OAuth page
  ↓
User authenticates with Google
  ↓
Google redirects to: http://localhost:8000/api/v1/auth/callback/google
  ↓
Backend creates/updates user and generates token
  ↓
Backend redirects to: http://localhost:5173/auth/callback?token=xxx&provider=google
  ↓
Frontend stores token and redirects to dashboard
```

---

## 7. Production Deployment

### Update Redirect URIs
When deploying to production, update all OAuth redirect URIs in each provider's console:

**Replace:**
- `http://localhost:8000` → `https://api.yourdomain.com`
- `http://localhost:5173` → `https://yourdomain.com`

### Update .env for Production
```bash
OAUTH_REDIRECT_URI=https://api.yourdomain.com/api/v1/auth/callback
FRONTEND_URL=https://yourdomain.com
```

---

## 8. Troubleshooting

### Common Issues

**Issue: "redirect_uri_mismatch" error**
- Solution: Ensure the redirect URI in your code exactly matches what's configured in the OAuth provider's console

**Issue: "Invalid client" error**
- Solution: Double-check your Client ID and Client Secret in the .env file

**Issue: User email not provided (Twitter)**
- Solution: Twitter doesn't provide email by default. Users will see an error message asking them to use a different provider

**Issue: OAuth callback not working**
- Solution: Check that the `/auth/callback` route is properly configured in App.tsx

---

## 9. Security Best Practices

1. **Never commit .env files** - Keep OAuth credentials secret
2. **Use HTTPS in production** - OAuth providers require HTTPS for production apps
3. **Implement CSRF protection** - The OAuth state parameter is used for this
4. **Validate redirect URIs** - Only allow whitelisted redirect URIs
5. **Store tokens securely** - Use httpOnly cookies in production instead of localStorage

---

## 10. Testing Without Real OAuth Credentials

For development/testing without setting up OAuth providers:

1. The social buttons will redirect to the OAuth endpoints
2. Without valid credentials, you'll see an error
3. Users can still sign up using email/password

To test the full flow, you need to set up at least one OAuth provider (Google is recommended as it's the easiest).

---

## Support

For issues or questions:
- Check the backend logs: `backend/server_log.txt`
- Check browser console for frontend errors
- Verify all redirect URIs match exactly
- Ensure all dependencies are installed

---

## Quick Start (Development)

If you just want to test with Google OAuth:

1. Set up Google OAuth (Steps 1-3 above)
2. Update `.env` with Google credentials
3. Restart backend server
4. Test signup with Google on the registration page

That's it! The other providers can be added later.
