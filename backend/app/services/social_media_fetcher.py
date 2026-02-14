"""
Social Media Profile Fetcher Service
Fetches follower counts and public profile data from various social platforms.

Supported Platforms:
- YouTube (via official API)
- Facebook Pages (via Graph API)
- Instagram (via Apify API)
- TikTok (via web scraping/RapidAPI)
- Twitter/X (basic info)
"""

import os
import re
import httpx
from typing import Optional, Dict, Any
from dataclasses import dataclass
from urllib.parse import urlparse
import json
from dotenv import load_dotenv

# Load environment variables from .env file
# Load environment variables from .env file
load_dotenv()


def parse_followers(value):
    """Parse follower count from string or int"""
    if value is None:
        return 0
    if isinstance(value, str):
        try:
            # Remove commas and non-numeric chars except digits
            clean_value = re.sub(r'[^\d]', '', value)
            return int(clean_value) if clean_value else 0
        except ValueError:
            return 0
    return int(value)


@dataclass
class SocialMediaProfile:
    """Standardized social media profile data"""
    platform: str
    username: str
    profile_url: str
    display_name: Optional[str] = None
    bio: Optional[str] = None
    profile_image: Optional[str] = None
    followers: int = 0
    following: int = 0
    posts_count: int = 0
    is_verified: bool = False
    engagement_rate: float = 0.0
    extra_data: Dict[str, Any] = None
    error: Optional[str] = None
    success: bool = False
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "platform": self.platform,
            "username": self.username,
            "profile_url": self.profile_url,
            "display_name": self.display_name,
            "bio": self.bio,
            "profile_image": self.profile_image,
            "followers": self.followers,
            "following": self.following,
            "posts_count": self.posts_count,
            "is_verified": self.is_verified,
            "engagement_rate": self.engagement_rate,
            "extra_data": self.extra_data or {},
            "error": self.error,
            "success": self.success
        }


class SocialMediaFetcher:
    """
    Service to fetch public profile data from social media platforms.
    """
    
    # API Keys from environment
    YOUTUBE_API_KEY = os.getenv('YOUTUBE_API_KEY', '')
    FACEBOOK_CLIENT_ID = os.getenv('FACEBOOK_CLIENT_ID', '')
    FACEBOOK_CLIENT_SECRET = os.getenv('FACEBOOK_CLIENT_SECRET', '')
    APIFY_API_TOKEN = os.getenv('APIFY_API_TOKEN', '')  # For Instagram scraping
    
    @staticmethod
    def detect_platform(url: str) -> Optional[str]:
        """Detect which social media platform a URL belongs to"""
        url_lower = url.lower()
        
        if 'youtube.com' in url_lower or 'youtu.be' in url_lower:
            return 'youtube'
        elif 'instagram.com' in url_lower:
            return 'instagram'
        elif 'facebook.com' in url_lower or 'fb.com' in url_lower:
            return 'facebook'
        elif 'tiktok.com' in url_lower:
            return 'tiktok'
        elif 'twitter.com' in url_lower or 'x.com' in url_lower:
            return 'twitter'
        elif 'linkedin.com' in url_lower:
            return 'linkedin'
        
        return None
    
    @staticmethod
    def extract_username(url: str, platform: str) -> Optional[str]:
        """Extract username/handle from social media URL"""
        try:
            parsed = urlparse(url if url.startswith('http') else f'https://{url}')
            path = parsed.path.strip('/')
            
            if platform == 'youtube':
                # Handle various YouTube URL formats
                if '@' in path:
                    return path.split('@')[1].split('/')[0]
                elif 'channel/' in path:
                    return path.split('channel/')[1].split('/')[0]
                elif 'c/' in path:
                    return path.split('c/')[1].split('/')[0]
                elif 'user/' in path:
                    return path.split('user/')[1].split('/')[0]
                return path.split('/')[0] if path else None
                
            elif platform == 'instagram':
                # instagram.com/username or instagram.com/username/
                parts = path.split('/')
                return parts[0] if parts[0] and parts[0] not in ['p', 'reel', 'stories'] else None
                
            elif platform == 'facebook':
                # facebook.com/pagename or facebook.com/profile.php?id=xxx
                if 'profile.php' in path:
                    return parsed.query.split('id=')[1].split('&')[0] if 'id=' in parsed.query else None
                parts = path.split('/')
                return parts[0] if parts[0] and parts[0] not in ['pages', 'groups'] else (parts[1] if len(parts) > 1 else None)
                
            elif platform == 'tiktok':
                # tiktok.com/@username
                if '@' in path:
                    return path.split('@')[1].split('/')[0].split('?')[0]
                return path.split('/')[0] if path else None
                
            elif platform == 'twitter':
                # twitter.com/username or x.com/username
                parts = path.split('/')
                return parts[0] if parts[0] and parts[0] not in ['i', 'home', 'search'] else None
                
            result = path.split('/')[0] if path else None
            return result.replace('@', '') if result else None
            
        except Exception as e:
            print(f"Error extracting username: {e}")
            return None
    
    @classmethod
    async def fetch_profile(cls, url: str, platform: Optional[str] = None) -> SocialMediaProfile:
        """
        Main entry point - fetch profile data from any supported social media URL or username.
        """
        if not platform:
            platform = cls.detect_platform(url)
        
        if not platform:
            return SocialMediaProfile(
                platform='unknown',
                username='',
                profile_url=url,
                error='Unsupported platform or invalid URL',
                success=False
            )
            
        # If input looks like just a username (no http, no www, doesn't end in .com/.in etc)
        is_url = 'http' in url.lower() or '/' in url or url.lower().endswith(('.com', '.in', '.org', '.net')) or 'www.' in url.lower()
        if not is_url:
            username_clean = url.replace('@', '')
            if platform == 'instagram':
                url = f"https://www.instagram.com/{username_clean}/"
            elif platform == 'tiktok':
                url = f"https://www.tiktok.com/@{username_clean}"
            elif platform == 'youtube':
                url = f"https://www.youtube.com/@{username_clean}"
            elif platform == 'facebook':
                url = f"https://www.facebook.com/{username_clean}/"
            elif platform == 'twitter':
                url = f"https://twitter.com/{username_clean}"
        
        username = cls.extract_username(url, platform)
        
        if not username:
            return SocialMediaProfile(
                platform=platform,
                username='',
                profile_url=url,
                error='Could not extract username from URL',
                success=False
            )
        
        # Route to platform-specific fetcher
        if platform == 'youtube':
            return await cls.fetch_youtube(username, url)
        elif platform == 'instagram':
            return await cls.fetch_instagram(username, url)
        elif platform == 'facebook':
            return await cls.fetch_facebook(username, url)
        elif platform == 'tiktok':
            return await cls.fetch_tiktok(username, url)
        elif platform == 'twitter':
            return await cls.fetch_twitter(username, url)
        else:
            return SocialMediaProfile(
                platform=platform,
                username=username,
                profile_url=url,
                error='Platform fetcher not implemented',
                success=False
            )
    
    @classmethod
    async def fetch_youtube(cls, username_or_id: str, original_url: str) -> SocialMediaProfile:
        """
        Fetch YouTube channel data using ONLY the official YouTube Data API.
        """
        api_key = cls.YOUTUBE_API_KEY
        
        if not api_key:
            return SocialMediaProfile(
                platform='youtube',
                username=username_or_id,
                profile_url=original_url,
                error="YouTube API Key missing. Please add YOUTUBE_API_KEY to .env",
                success=False
            )
        
        try:
            async with httpx.AsyncClient() as client:
                # 1. Determine Channel ID
                channel_id = None
                if username_or_id.startswith('UC') and len(username_or_id) == 24:
                    channel_id = username_or_id
                else:
                    # Search for channel
                    search_url = "https://www.googleapis.com/youtube/v3/search"
                    params = {
                        'part': 'snippet',
                        'q': username_or_id,
                        'type': 'channel',
                        'maxResults': 1,
                        'key': api_key
                    }
                    resp = await client.get(search_url, params=params)
                    
                    if resp.status_code == 403:
                        error_msg = "YouTube API access forbidden. Ensure 'YouTube Data API v3' is enabled in Google Cloud Console."
                        return SocialMediaProfile(platform='youtube', username=username_or_id, profile_url=original_url, error=error_msg, success=False)
                    
                    if resp.status_code == 200:
                        data = resp.json()
                        if data.get('items'):
                            channel_id = data['items'][0]['snippet']['channelId']
                
                # 2. Get full details
                if channel_id:
                    channel_url = "https://www.googleapis.com/youtube/v3/channels"
                    params = {
                        'part': 'snippet,statistics',
                        'id': channel_id,
                        'key': api_key
                    }
                    resp = await client.get(channel_url, params=params)
                    if resp.status_code == 200:
                        data = resp.json()
                        if data.get('items'):
                            item = data['items'][0]
                            snippet = item.get('snippet', {})
                            stats = item.get('statistics', {})
                            
                            # Calculate engagement rate from recent videos
                            engagement_rate = await cls._calculate_youtube_engagement_rate(
                                channel_id=channel_id,
                                api_key=api_key,
                                client=client
                            )
                            
                            return SocialMediaProfile(
                                platform='youtube',
                                username=snippet.get('customUrl', username_or_id).replace('@', ''),
                                profile_url=f"https://youtube.com/@{snippet.get('customUrl', username_or_id).replace('@', '')}",
                                display_name=snippet.get('title', ''),
                                bio=snippet.get('description', '')[:500],
                                profile_image=snippet.get('thumbnails', {}).get('high', {}).get('url'),
                                followers=int(stats.get('subscriberCount', 0)),
                                posts_count=int(stats.get('videoCount', 0)),
                                engagement_rate=engagement_rate,
                                success=True,
                                extra_data={'channel_id': channel_id}
                            )

                return SocialMediaProfile(
                    platform='youtube',
                    username=username_or_id,
                    profile_url=original_url,
                    error="Channel not found or API error.",
                    success=False
                )
                
        except Exception as e:
            print(f"YouTube API error: {e}")
            return SocialMediaProfile(platform='youtube', username=username_or_id, profile_url=original_url, error=f"YouTube API error: {str(e)}", success=False)
    
    @classmethod
    async def _calculate_youtube_engagement_rate(
        cls,
        channel_id: str,
        api_key: str,
        client: httpx.AsyncClient,
        video_count: int = 10
    ) -> float:
        """
        Calculate YouTube engagement rate from recent videos.
        
        Formula: (Total Likes + Total Comments) / Total Views × 100
        
        Args:
            channel_id: YouTube channel ID
            api_key: YouTube Data API key
            client: httpx AsyncClient instance
            video_count: Number of recent videos to analyze (default: 10)
        
        Returns:
            Engagement rate as a percentage (0.0 - 100.0)
        """
        try:
            # Step 1: Get recent video IDs from the channel
            search_url = "https://www.googleapis.com/youtube/v3/search"
            search_params = {
                'part': 'id',
                'channelId': channel_id,
                'type': 'video',
                'order': 'date',
                'maxResults': video_count,
                'key': api_key
            }
            
            search_resp = await client.get(search_url, params=search_params)
            
            if search_resp.status_code != 200:
                print(f"Failed to fetch recent videos: {search_resp.status_code}")
                return 0.0
            
            search_data = search_resp.json()
            video_items = search_data.get('items', [])
            
            if not video_items:
                print("No videos found for engagement calculation")
                return 0.0
            
            # Extract video IDs
            video_ids = [item['id']['videoId'] for item in video_items if 'videoId' in item.get('id', {})]
            
            if not video_ids:
                return 0.0
            
            # Step 2: Get video statistics (views, likes, comments)
            videos_url = "https://www.googleapis.com/youtube/v3/videos"
            videos_params = {
                'part': 'statistics',
                'id': ','.join(video_ids),
                'key': api_key
            }
            
            videos_resp = await client.get(videos_url, params=videos_params)
            
            if videos_resp.status_code != 200:
                print(f"Failed to fetch video statistics: {videos_resp.status_code}")
                return 0.0
            
            videos_data = videos_resp.json()
            video_stats = videos_data.get('items', [])
            
            # Step 3: Calculate total engagement metrics
            total_views = 0
            total_likes = 0
            total_comments = 0
            
            for video in video_stats:
                stats = video.get('statistics', {})
                total_views += int(stats.get('viewCount', 0))
                total_likes += int(stats.get('likeCount', 0))
                total_comments += int(stats.get('commentCount', 0))
            
            # Step 4: Calculate engagement rate
            if total_views > 0:
                engagement_rate = ((total_likes + total_comments) / total_views) * 100
                return round(engagement_rate, 2)
            else:
                return 0.0
                
        except Exception as e:
            print(f"YouTube engagement rate calculation error: {e}")
            return 0.0
    
    @classmethod
    async def fetch_instagram(cls, username: str, original_url: str) -> SocialMediaProfile:
        """
        Fetch Instagram profile data.
        1. Try Apify if API token is present
        2. Fallback to free InstagramScraper
        """
        apify_token = cls.APIFY_API_TOKEN
        
        # 1. Try Apify first if token exists
        if apify_token:
            profile = await cls._fetch_instagram_apify(username, original_url, apify_token)
            if profile.success:
                return profile
            print(f"Apify failed, falling back to free scraper: {profile.error}")
        
        # 2. Fallback to free scraper
        print(f"Using free Instagram scraper for {username}...")
        try:
            from app.services.instagram_scraper import InstagramScraper
            scraper = InstagramScraper()
            data = await scraper.get_profile_data(username)
            
            if data:
                profile = SocialMediaProfile(
                    platform='instagram',
                    username=data.get('username', username),
                    profile_url=f"https://instagram.com/{data.get('username', username)}",
                    display_name=data.get('full_name', ''),
                    bio=data.get('biography', ''),
                    profile_image=data.get('profile_pic_url', ''),
                    followers=data.get('follower_count', 0),
                    following=data.get('following_count', 0),
                    posts_count=data.get('postsCount', 0), # note: key might be different in free scraper, but usually similar
                    is_verified=data.get('is_verified', False),
                    extra_data={
                        'is_private': data.get('is_private', False),
                        'source': 'free_scraper'
                    },
                    success=True
                )
                
                # Calculate engagement rate using Apify if token is available
                if apify_token and profile.followers > 0:
                    try:
                        print(f"Calculating engagement rate via Apify for fallback profile...")
                        rate = await cls._calculate_instagram_engagement_rate(
                            username=profile.username,
                            followers=profile.followers,
                            api_token=apify_token
                        )
                        profile.engagement_rate = rate
                    except Exception as e:
                        print(f"Failed to calculate engagement rate in fallback: {e}")
                
                return profile
        except Exception as e:
            print(f"Free scraper error: {e}")
            
        return SocialMediaProfile(
            platform='instagram',
            username=username,
            profile_url=original_url,
            error="Failed to fetch Instagram data. Apify token missing/invalid and free scraper failed.",
            success=False
        )

    @classmethod
    async def _fetch_instagram_apify(cls, username: str, original_url: str, api_token: str) -> SocialMediaProfile:
        """Fetch Instagram data via Apify - starts new actor run for each request"""
        import asyncio
        
        username = username.replace('@', '').strip()
        
        try:
            async with httpx.AsyncClient(timeout=60) as client:
                # Start a new actor run for this specific username
                run_url = f"https://api.apify.com/v2/acts/apify~instagram-followers-count-scraper/runs?token={api_token}"
                
                actor_input = {
                    "usernames": [username],
                    "maxRequestRetries": 3
                }
                
                headers = {"Content-Type": "application/json"}
                
                # Start the actor
                response = await client.post(run_url, json=actor_input, headers=headers)
                
                if response.status_code != 201:
                    print(f"Failed to start actor: {response.status_code}")
                    return SocialMediaProfile(
                        platform='instagram',
                        username=username,
                        profile_url=original_url,
                        error=f"Failed to start scraper: {response.status_code}",
                        success=False
                    )
                
                run_data = response.json()
                default_dataset_id = run_data.get('data', {}).get('defaultDatasetId')
                
                # Poll for results
                max_wait = 30
                poll_interval = 2
                elapsed = 0
                
                while elapsed < max_wait:
                    await asyncio.sleep(poll_interval)
                    elapsed += poll_interval
                    
                    # Get dataset items
                    dataset_url = f"https://api.apify.com/v2/datasets/{default_dataset_id}/items?token={api_token}"
                    dataset_response = await client.get(dataset_url)
                    
                    if dataset_response.status_code == 200:
                        items = dataset_response.json()
                        
                        if items and len(items) > 0:
                            # Found results!
                            result = items[0]
                            
                            # Calculate engagement rate using SocialInsider methodology
                            followers = parse_followers(result.get('followersCount', 0))
                            engagement_rate = await cls._calculate_instagram_engagement_rate(
                                username=result.get('username', username),
                                followers=followers,
                                api_token=api_token
                            )
                            
                            followers_count = parse_followers(result.get('followersCount', 0))
                            
                            # If followers is 0, something is wrong (unless it's a new account, but unlikely for influencers)
                            if followers_count == 0:
                                print(f"⚠️ Apify returned 0 followers for {username}. Treating as failure to trigger fallback.")
                                return SocialMediaProfile(
                                    platform='instagram',
                                    username=username,
                                    profile_url=original_url,
                                    error="Apify returned 0 followers",
                                    success=False
                                )

                            return SocialMediaProfile(
                                platform='instagram',
                                username=result.get('username', username),
                                profile_url=f"https://instagram.com/{result.get('username', username)}",
                                display_name=result.get('fullName', ''),
                                bio=result.get('biography', ''),
                                profile_image=result.get('profilePicUrl', ''),
                                followers=followers_count,
                                following=result.get('followsCount', 0),
                                posts_count=result.get('postsCount', 0),
                                is_verified=result.get('verified', False),
                                engagement_rate=engagement_rate,
                                extra_data={
                                    'is_private': result.get('private', False),
                                    'external_url': result.get('externalUrl', ''),
                                    'source': 'apify_on_demand'
                                },
                                success=True
                            )
                
                return SocialMediaProfile(
                    platform='instagram',
                    username=username,
                    profile_url=original_url,
                    error="Timeout waiting for scraper results",
                    success=False
                )
                
        except Exception as e:
            print(f"Instagram Apify error: {e}")
            return SocialMediaProfile(
                platform='instagram',
                username=username,
                profile_url=original_url,
                error=f"Apify error: {str(e)}",
                success=False
            )
    
    @classmethod
    async def _calculate_instagram_engagement_rate(cls, username: str, followers: int, api_token: str) -> float:
        """Calculate engagement rate by fetching recent posts and their engagement"""
        try:
            import asyncio
            
            async with httpx.AsyncClient(timeout=45) as client:
                # Fetch recent posts to calculate engagement
                # Using general Instagram Scraper with resultsType: posts
                run_url = f"https://api.apify.com/v2/acts/apify~instagram-scraper/runs?token={api_token}"
                
                actor_input = {
                    "directUrls": [f"https://www.instagram.com/{username}/"],
                    "resultsType": "posts",
                    "resultsLimit": 12,  # Get last 12 posts for engagement calculation
                    "searchLimit": 1,
                    "searchType": "user"
                }
                
                response = await client.post(run_url, json=actor_input, headers={"Content-Type": "application/json"})
                
                if response.status_code != 201:
                    print(f"Failed to start engagement scraper: {response.status_code}")
                    return 0.0
                
                run_data = response.json()
                dataset_id = run_data.get('data', {}).get('defaultDatasetId')
                
                # Wait for results (shorter timeout for engagement)
                max_wait = 20
                poll_interval = 2
                elapsed = 0
                
                while elapsed < max_wait:
                    await asyncio.sleep(poll_interval)
                    elapsed += poll_interval
                    
                    dataset_url = f"https://api.apify.com/v2/datasets/{dataset_id}/items?token={api_token}"
                    dataset_response = await client.get(dataset_url)
                    
                    if dataset_response.status_code == 200:
                        posts = dataset_response.json()
                        
                        if posts and len(posts) > 0:
                            # Calculate average engagement from posts
                            total_engagement = 0
                            post_count = 0
                            
                            for post in posts[:12]:  # Use up to 12 recent posts
                                likes = post.get('likesCount', 0)
                                comments = post.get('commentsCount', 0)
                                total_engagement += (likes + comments)
                                post_count += 1
                            
                            if post_count > 0 and followers > 0:
                                avg_engagement = total_engagement / post_count
                                engagement_rate = (avg_engagement / followers) * 100
                                return round(engagement_rate, 2)
                
                return 0.0
                
        except Exception as e:
            print(f"Engagement rate calculation error: {e}")
            return 0.0


    async def _fetch_instagram_basic(cls, username: str, original_url: str) -> SocialMediaProfile:
        """Basic fallback for Instagram (limited functionality)"""
        return SocialMediaProfile(
            platform='instagram',
            username=username,
            profile_url=f"https://instagram.com/{username}",
            display_name=username,
            error='Instagram requires RapidAPI key for data fetching. Add RAPIDAPI_KEY to .env',
            success=False
        )
    
    @classmethod
    async def fetch_facebook(cls, page_name: str, original_url: str) -> SocialMediaProfile:
        """
        Fetch Facebook Page data using Graph API.
        Only works for public Pages, not personal profiles.
        """
        client_id = cls.FACEBOOK_CLIENT_ID
        client_secret = cls.FACEBOOK_CLIENT_SECRET
        
        if not client_id or not client_secret:
            return SocialMediaProfile(
                platform='facebook',
                username=page_name,
                profile_url=original_url,
                error='Facebook credentials not configured',
                success=False
            )
        
        try:
            async with httpx.AsyncClient() as client:
                # Get app access token
                token_url = "https://graph.facebook.com/oauth/access_token"
                token_params = {
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "grant_type": "client_credentials"
                }
                
                token_resp = await client.get(token_url, params=token_params)
                
                if token_resp.status_code != 200:
                    return SocialMediaProfile(
                        platform='facebook',
                        username=page_name,
                        profile_url=original_url,
                        error='Failed to authenticate with Facebook',
                        success=False
                    )
                
                access_token = token_resp.json().get('access_token')
                
                # Fetch page data
                # Note: App access tokens can only access public page info
                page_url = f"https://graph.facebook.com/v18.0/{page_name}"
                page_params = {
                    "fields": "id,name,about,category,fan_count,followers_count,picture.type(large),verification_status,website",
                    "access_token": access_token
                }
                
                page_resp = await client.get(page_url, params=page_params)
                
                if page_resp.status_code == 200:
                    data = page_resp.json()
                    
                    return SocialMediaProfile(
                        platform='facebook',
                        username=page_name,
                        profile_url=f"https://facebook.com/{page_name}",
                        display_name=data.get('name', page_name),
                        bio=data.get('about', ''),
                        profile_image=data.get('picture', {}).get('data', {}).get('url'),
                        followers=data.get('followers_count', 0) or data.get('fan_count', 0),
                        is_verified=data.get('verification_status') == 'blue_verified',
                        extra_data={
                            'page_id': data.get('id'),
                            'category': data.get('category', ''),
                            'fan_count': data.get('fan_count', 0),
                            'website': data.get('website', '')
                        },
                        success=True
                    )
                else:
                    error_data = page_resp.json()
                    error_msg = error_data.get('error', {}).get('message', 'Page not found or not accessible')
                    
                    return SocialMediaProfile(
                        platform='facebook',
                        username=page_name,
                        profile_url=original_url,
                        error=f'Facebook: {error_msg}',
                        success=False
                    )
                    
        except Exception as e:
            print(f"Facebook API error: {e}")
            return SocialMediaProfile(
                platform='facebook',
                username=page_name,
                profile_url=original_url,
                error=f'Failed to fetch Facebook data: {str(e)}',
                success=False
            )
    
    @classmethod
    async def fetch_tiktok(cls, username: str, original_url: str) -> SocialMediaProfile:
        """
        Fetch TikTok profile data.
        Uses RapidAPI if available.
        """
        rapidapi_key = cls.RAPIDAPI_KEY
        
        if rapidapi_key:
            return await cls._fetch_tiktok_rapidapi(username, original_url, rapidapi_key)
        
        return SocialMediaProfile(
            platform='tiktok',
            username=username,
            profile_url=f"https://tiktok.com/@{username}",
            display_name=username,
            error='TikTok requires RapidAPI key for data fetching. Add RAPIDAPI_KEY to .env',
            success=False
        )
    
    @classmethod
    async def _fetch_tiktok_rapidapi(cls, username: str, original_url: str, api_key: str) -> SocialMediaProfile:
        """Fetch TikTok data via RapidAPI"""
        try:
            async with httpx.AsyncClient() as client:
                url = "https://tiktok-scraper7.p.rapidapi.com/user/info"
                headers = {
                    "X-RapidAPI-Key": api_key,
                    "X-RapidAPI-Host": "tiktok-scraper7.p.rapidapi.com"
                }
                params = {"unique_id": username}
                
                resp = await client.get(url, headers=headers, params=params, timeout=15)
                
                if resp.status_code == 200:
                    result = resp.json()
                    data = result.get('data', {}).get('user', {})
                    stats = result.get('data', {}).get('stats', {})
                    
                    return SocialMediaProfile(
                        platform='tiktok',
                        username=data.get('uniqueId', username),
                        profile_url=f"https://tiktok.com/@{username}",
                        display_name=data.get('nickname', ''),
                        bio=data.get('signature', ''),
                        profile_image=data.get('avatarLarger') or data.get('avatarMedium'),
                        followers=stats.get('followerCount', 0),
                        following=stats.get('followingCount', 0),
                        posts_count=stats.get('videoCount', 0),
                        is_verified=data.get('verified', False),
                        extra_data={
                            'likes': stats.get('heartCount', 0),
                            'is_private': data.get('privateAccount', False),
                            'region': data.get('region', '')
                        },
                        success=True
                    )
                    
        except Exception as e:
            print(f"TikTok RapidAPI error: {e}")
        
        return SocialMediaProfile(
            platform='tiktok',
            username=username,
            profile_url=f"https://tiktok.com/@{username}",
            error='Failed to fetch TikTok data',
            success=False
        )
    
    @classmethod
    async def fetch_twitter(cls, username: str, original_url: str) -> SocialMediaProfile:
        """
        Fetch Twitter/X profile data.
        Twitter API v2 requires paid access, so returns basic info only.
        """
        return SocialMediaProfile(
            platform='twitter',
            username=username,
            profile_url=f"https://twitter.com/{username}",
            display_name=username,
            error='Twitter/X API requires paid access ($100/month). Data not available.',
            success=False
        )
    
    @classmethod
    async def fetch_multiple(cls, urls: list[str]) -> list[SocialMediaProfile]:
        """Fetch profiles from multiple URLs"""
        import asyncio
        tasks = [cls.fetch_profile(url) for url in urls]
        return await asyncio.gather(*tasks)


# Convenience function for direct use
async def get_social_profile(url: str) -> Dict[str, Any]:
    """
    Get social media profile data from a URL.
    
    Usage:
        data = await get_social_profile("https://instagram.com/username")
        print(data['followers'])
    """
    profile = await SocialMediaFetcher.fetch_profile(url)
    return profile.to_dict()
