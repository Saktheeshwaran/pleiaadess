"""
OAuth 2.0 Service for Social Authentication
Supports Google, Facebook, Twitter, and LinkedIn
"""
from authlib.integrations.starlette_client import OAuth
from typing import Optional, Dict, Any
import httpx
import os

from app.core.config import settings

# Initialize OAuth
oauth = OAuth()

# Google OAuth Configuration
oauth.register(
    name='google',
    client_id=settings.GOOGLE_CLIENT_ID,
    client_secret=settings.GOOGLE_CLIENT_SECRET,
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={
        'scope': 'openid email profile'
    }
)

# Facebook OAuth Configuration
oauth.register(
    name='facebook',
    client_id=settings.FACEBOOK_CLIENT_ID,
    client_secret=settings.FACEBOOK_CLIENT_SECRET,
    authorize_url='https://www.facebook.com/v18.0/dialog/oauth',
    access_token_url='https://graph.facebook.com/v18.0/oauth/access_token',
    api_base_url='https://graph.facebook.com/v18.0/',
    client_kwargs={
        'scope': 'email public_profile pages_show_list instagram_basic instagram_manage_insights'
    }
)

# Twitter OAuth 2.0 Configuration
oauth.register(
    name='twitter',
    client_id=settings.TWITTER_CLIENT_ID,
    client_secret=settings.TWITTER_CLIENT_SECRET,
    authorize_url='https://twitter.com/i/oauth2/authorize',
    access_token_url='https://api.twitter.com/2/oauth2/token',
    api_base_url='https://api.twitter.com/2/',
    client_kwargs={
        'scope': 'tweet.read users.read',
        'code_challenge_method': 'S256'
    }
)

# LinkedIn OAuth Configuration
oauth.register(
    name='linkedin',
    client_id=settings.LINKEDIN_CLIENT_ID,
    client_secret=settings.LINKEDIN_CLIENT_SECRET,
    authorize_url='https://www.linkedin.com/oauth/v2/authorization',
    access_token_url='https://www.linkedin.com/oauth/v2/accessToken',
    api_base_url='https://api.linkedin.com/v2/',
    client_kwargs={
        'scope': 'r_liteprofile r_emailaddress'
    }
)


class OAuthService:
    """Service for handling OAuth authentication"""
    
    @staticmethod
    async def get_google_user_info(token: str) -> Optional[Dict[str, Any]]:
        """Fetch user info from Google"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    'https://www.googleapis.com/oauth2/v2/userinfo',
                    headers={'Authorization': f'Bearer {token}'}
                )
                if response.status_code == 200:
                    return response.json()
        except Exception as e:
            print(f"Error fetching Google user info: {e}")
        return None
    
    @staticmethod
    async def get_facebook_user_info(token: str) -> Optional[Dict[str, Any]]:
        """Fetch user info from Facebook"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    'https://graph.facebook.com/v18.0/me',
                    params={
                        'fields': 'id,name,email,picture',
                        'access_token': token
                    }
                )
                if response.status_code == 200:
                    return response.json()
        except Exception as e:
            print(f"Error fetching Facebook user info: {e}")
        return None
    
    @staticmethod
    async def get_twitter_user_info(token: str) -> Optional[Dict[str, Any]]:
        """Fetch user info from Twitter"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    'https://api.twitter.com/2/users/me',
                    params={'user.fields': 'profile_image_url'},
                    headers={'Authorization': f'Bearer {token}'}
                )
                if response.status_code == 200:
                    return response.json()
        except Exception as e:
            print(f"Error fetching Twitter user info: {e}")
        return None
    
    @staticmethod
    async def get_linkedin_user_info(token: str) -> Optional[Dict[str, Any]]:
        """Fetch user info from LinkedIn"""
        try:
            async with httpx.AsyncClient() as client:
                # Get profile info
                profile_response = await client.get(
                    'https://api.linkedin.com/v2/me',
                    headers={'Authorization': f'Bearer {token}'}
                )
                
                # Get email
                email_response = await client.get(
                    'https://api.linkedin.com/v2/emailAddress?q=members&projection=(elements*(handle~))',
                    headers={'Authorization': f'Bearer {token}'}
                )
                
                if profile_response.status_code == 200 and email_response.status_code == 200:
                    profile_data = profile_response.json()
                    email_data = email_response.json()
                    
                    # Combine the data
                    return {
                        **profile_data,
                        'email': email_data.get('elements', [{}])[0].get('handle~', {}).get('emailAddress')
                    }
        except Exception as e:
            print(f"Error fetching LinkedIn user info: {e}")
        return None
    
    @staticmethod
    async def get_facebook_pages(token: str) -> Optional[list]:
        """Fetch Facebook Pages managed by the user"""
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    'https://graph.facebook.com/v18.0/me/accounts',
                    params={'access_token': token}
                )
                if response.status_code == 200:
                    data = response.json()
                    return data.get('data', [])
        except Exception as e:
            print(f"Error fetching Facebook pages: {e}")
        return None
    
    @staticmethod
    async def get_instagram_account(pages: list, token: str) -> Optional[Dict[str, Any]]:
        """Find Instagram Business account linked to Facebook Pages"""
        if not pages:
            return None
        
        try:
            async with httpx.AsyncClient() as client:
                for page in pages:
                    page_id = page.get('id')
                    if not page_id:
                        continue
                    
                    # Check if this page has an Instagram Business account
                    response = await client.get(
                        f'https://graph.facebook.com/v18.0/{page_id}',
                        params={
                            'fields': 'instagram_business_account',
                            'access_token': token
                        }
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        instagram_account = data.get('instagram_business_account')
                        if instagram_account:
                            return instagram_account
        except Exception as e:
            print(f"Error fetching Instagram account: {e}")
        return None
    
    @staticmethod
    async def get_instagram_profile(instagram_id: str, token: str) -> Optional[Dict[str, Any]]:
        """Fetch Instagram Business profile data and insights"""
        try:
            async with httpx.AsyncClient() as client:
                # Fetch profile data
                response = await client.get(
                    f'https://graph.facebook.com/v18.0/{instagram_id}',
                    params={
                        'fields': 'username,followers_count,follows_count,media_count,profile_picture_url,biography',
                        'access_token': token
                    }
                )
                
                if response.status_code == 200:
                    profile_data = response.json()
                    
                    # Try to fetch insights (may fail if permissions not granted)
                    try:
                        insights_response = await client.get(
                            f'https://graph.facebook.com/v18.0/{instagram_id}/insights',
                            params={
                                'metric': 'impressions,reach,profile_views',
                                'period': 'day',
                                'access_token': token
                            }
                        )
                        
                        if insights_response.status_code == 200:
                            insights_data = insights_response.json()
                            profile_data['insights'] = insights_data.get('data', [])
                    except Exception as insights_error:
                        print(f"Could not fetch insights (may need additional permissions): {insights_error}")
                        profile_data['insights'] = []
                    
                    # Calculate engagement rate (simplified)
                    # Engagement rate = (likes + comments) / followers * 100
                    # For now, we'll estimate based on available data
                    followers = profile_data.get('followers_count', 0)
                    if followers > 0:
                        # Rough estimate: 3-5% is typical for Instagram
                        # We'll calculate more accurately when we have post data
                        profile_data['estimated_engagement_rate'] = 3.5
                    else:
                        profile_data['estimated_engagement_rate'] = 0.0
                    
                    return profile_data
        except Exception as e:
            print(f"Error fetching Instagram profile: {e}")
        return None
    
    @staticmethod
    def normalize_user_data(provider: str, user_data: Dict[str, Any]) -> Dict[str, Any]:
        """Normalize user data from different providers to a common format"""
        if provider == 'google':
            return {
                'email': user_data.get('email'),
                'full_name': user_data.get('name'),
                'profile_picture': user_data.get('picture'),
                'provider_id': user_data.get('id'),
                'provider': 'google'
            }
        elif provider == 'facebook':
            return {
                'email': user_data.get('email'),
                'full_name': user_data.get('name'),
                'profile_picture': user_data.get('picture', {}).get('data', {}).get('url'),
                'provider_id': user_data.get('id'),
                'provider': 'facebook'
            }
        elif provider == 'twitter':
            data = user_data.get('data', {})
            return {
                'email': None,  # Twitter doesn't provide email by default
                'full_name': data.get('name'),
                'profile_picture': data.get('profile_image_url'),
                'provider_id': data.get('id'),
                'provider': 'twitter',
                'username': data.get('username')
            }
        elif provider == 'linkedin':
            first_name = user_data.get('localizedFirstName', '')
            last_name = user_data.get('localizedLastName', '')
            return {
                'email': user_data.get('email'),
                'full_name': f"{first_name} {last_name}".strip(),
                'profile_picture': None,
                'provider_id': user_data.get('id'),
                'provider': 'linkedin'
            }
        
        return {}


oauth_service = OAuthService()
