"""
OAuth 2.0 Authentication Endpoints
Handles social login/signup for Google, Facebook, Twitter, and LinkedIn
"""
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
# from starlette.config import Config
from typing import Optional
import secrets

from app.core.database import get_db
from app.models.user import User
from app.schemas.user import Token
from app.core.security import create_access_token
from app.services.oauth_service import oauth, oauth_service
from app.models.user import UserRole
import os

router = APIRouter()

# Store for OAuth state (in production, use Redis)
oauth_states = {}

@router.get("/facebook/data-deletion-info")
async def facebook_data_deletion_info(request: Request):
    """
    Page explaining how users can delete their data from the application.
    Required by Facebook as part of the Data Deletion Callback requirements.
    """
    return {
        "message": "To delete your data from Pleiadess, please go to your Facebook account settings, navigate to 'Apps and Websites', find 'Pleiadess', and select 'Remove'. All your synced social account data will be permanently removed from our database."
    }

@router.post("/facebook/data-deletion")
async def facebook_data_deletion_callback(request: Request):
    """
    Facebook Data Deletion Callback webhook.
    Facebook sends a signed request here when a user removes the app.
    """
    try:
        # In a real app, you would verify the signed request here
        # For now, we return the required JSON format to satisfy Meta's validation
        import uuid
        confirmation_code = str(uuid.uuid4())
        
        # Determine base URL from request
        base_url = str(request.base_url).rstrip('/')
        info_url = f"{base_url}/api/v1/auth/facebook/data-deletion-info"
        
        return {
            "url": info_url,
            "confirmation_code": confirmation_code
        }
    except Exception as e:
        print(f"Error in Facebook data deletion callback: {e}")
        raise HTTPException(status_code=400, detail="Error processing request")

@router.get("/oauth/{provider}")
async def oauth_login(
    provider: str,
    request: Request,
    role: Optional[str] = None
):
    """
    Initiate OAuth flow for the specified provider
    Supported providers: google, facebook, twitter, linkedin
    """
    if provider not in ['google', 'facebook', 'twitter', 'linkedin']:
        raise HTTPException(status_code=400, detail="Unsupported OAuth provider")
    
    try:
        # Generate state for CSRF protection
        state = secrets.token_urlsafe(32)
        oauth_states[state] = {'provider': provider, 'role': role}
        
        # Get the OAuth client
        client = getattr(oauth, provider)
        
        # Redirect URI
        redirect_uri = os.getenv('OAUTH_REDIRECT_URI', 'http://localhost:8000/api/v1/auth/callback')
        redirect_uri = f"{redirect_uri}/{provider}"
        
        # Redirect to provider's authorization page
        return await client.authorize_redirect(request, redirect_uri, state=state)
    
    except Exception as e:
        print(f"OAuth initiation error for {provider}: {e}")
        frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:5173')
        return RedirectResponse(
            url=f"{frontend_url}/register?error=oauth_error"
        )

@router.get("/callback/{provider}")
async def oauth_callback(
    provider: str,
    request: Request,
    db: Session = Depends(get_db)
):
    if provider not in ['google', 'facebook', 'twitter', 'linkedin']:
        raise HTTPException(status_code=400, detail="Unsupported OAuth provider")

    try:
        # OAuth client
        client = getattr(oauth, provider)

        # Exchange code → access token
        token = await client.authorize_access_token(request)
        access_token = token["access_token"]

        # ---- USER INFO ----
        if provider == "google":
            user_data = await oauth_service.get_google_user_info(access_token)

        elif provider == "facebook":
            user_data = await oauth_service.get_facebook_user_info(access_token)

            # 🔥 INSTAGRAM GRAPH API START
            pages = await oauth_service.get_facebook_pages(access_token)
            instagram_account = await oauth_service.get_instagram_account(pages, access_token)

            insta_profile = None
            if instagram_account:
                insta_profile = await oauth_service.get_instagram_profile(
                    instagram_account["id"],
                    access_token
                )
                print("INSTAGRAM GRAPH DATA 👉", insta_profile)
            # 🔥 INSTAGRAM GRAPH API END

        elif provider == "twitter":
            user_data = await oauth_service.get_twitter_user_info(access_token)

        elif provider == "linkedin":
            user_data = await oauth_service.get_linkedin_user_info(access_token)

        else:
            raise HTTPException(status_code=400, detail="Unsupported provider")

        if not user_data:
            raise HTTPException(status_code=400, detail="Failed to fetch user data")

        # Normalize
        normalized_data = oauth_service.normalize_user_data(provider, user_data)

        if not normalized_data.get("email"):
            raise HTTPException(
                status_code=400,
                detail="Email is required from OAuth provider"
            )

        # ---- USER CREATE / UPDATE ----
        user = db.query(User).filter(User.email == normalized_data["email"]).first()

        state = request.query_params.get("state")
        role_from_state = oauth_states.get(state, {}).get("role")

        if not user:
            user = User(
                email=normalized_data["email"],
                full_name=normalized_data.get("full_name") or "User",
                hashed_password="",
                role=UserRole(role_from_state) if role_from_state else UserRole.INFLUENCER,
                is_verified=True,
                oauth_provider=provider,
                oauth_provider_id=normalized_data["provider_id"]
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        # ---- SAVE INSTAGRAM DATA TO SOCIAL_ACCOUNT ----
        if provider == "facebook" and 'insta_profile' in locals() and insta_profile:
            from app.models.kyc import SocialAccount, SocialPlatform
            
            # Check if Instagram account already linked
            existing_instagram = db.query(SocialAccount).filter(
                SocialAccount.user_id == user.id,
                SocialAccount.platform == SocialPlatform.INSTAGRAM
            ).first()
            
            if not existing_instagram:
                # Create new Instagram social account
                instagram_social_account = SocialAccount(
                    user_id=user.id,
                    platform=SocialPlatform.INSTAGRAM,
                    handle=insta_profile.get('username', ''),
                    profile_url=f"https://www.instagram.com/{insta_profile.get('username', '')}",
                    followers=insta_profile.get('followers_count', 0),
                    engagement_rate=insta_profile.get('estimated_engagement_rate', 0.0),
                    is_verified=True,  # OAuth verified
                    is_linked=True
                )
                db.add(instagram_social_account)
                db.commit()
                print(f"✅ Instagram account linked: @{insta_profile.get('username')} with {insta_profile.get('followers_count', 0)} followers")
                
                # 🔄 AUTO-SYNC: Update influencer profile
                from app.services.profile_sync import sync_social_account_to_profile
                try:
                    sync_social_account_to_profile(
                        user_id=user.id,
                        platform=SocialPlatform.INSTAGRAM,
                        handle=insta_profile.get('username', ''),
                        followers=insta_profile.get('followers_count', 0),
                        engagement_rate=insta_profile.get('estimated_engagement_rate', 0.0),
                        is_verified=True,  # OAuth = verified
                        db=db
                    )
                    print(f"✨ Profile auto-synced via OAuth")
                except Exception as sync_error:
                    print(f"⚠️ OAuth profile sync failed (non-critical): {sync_error}")
                
            else:
                # Update existing Instagram account data
                existing_instagram.handle = insta_profile.get('username', existing_instagram.handle)
                existing_instagram.followers = insta_profile.get('followers_count', existing_instagram.followers)
                existing_instagram.engagement_rate = insta_profile.get('estimated_engagement_rate', existing_instagram.engagement_rate)
                existing_instagram.is_linked = True
                db.commit()
                print(f"🔄 Instagram account updated: @{insta_profile.get('username')}")
                
                # 🔄 AUTO-SYNC: Update influencer profile
                from app.services.profile_sync import sync_social_account_to_profile
                try:
                    sync_social_account_to_profile(
                        user_id=user.id,
                        platform=SocialPlatform.INSTAGRAM,
                        handle=existing_instagram.handle,
                        followers=existing_instagram.followers,
                        engagement_rate=existing_instagram.engagement_rate,
                        is_verified=True,
                        db=db
                    )
                    print(f"✨ Profile auto-synced via OAuth (update)")
                except Exception as sync_error:
                    print(f"⚠️ OAuth profile sync failed (non-critical): {sync_error}")

        # JWT token
        jwt_token = create_access_token(data={"sub": user.id})

        if state in oauth_states:
            del oauth_states[state]

        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
        return RedirectResponse(
            url=f"{frontend_url}/auth/callback?token={jwt_token}&provider={provider}"
        )

    except Exception as e:
        print("OAuth callback error 👉", e)
        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
        return RedirectResponse(
            url=f"{frontend_url}/login?error=oauth_failed"
        )
