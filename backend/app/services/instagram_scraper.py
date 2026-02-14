"""
Free Instagram scraper - no API key required
Uses multiple methods to fetch Instagram profile data
"""
import httpx
import json
import re
from typing import Optional, Dict
import subprocess
import sys

class InstagramScraper:
    """Free Instagram scraper using public web data"""
    
    def __init__(self):
        self.base_url = "https://www.instagram.com"
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Cache-Control": "max-age=0"
        }
    
    async def get_profile_data(self, username: str) -> Optional[Dict]:
        """
        Fetch Instagram profile data from public web page
        
        Args:
            username: Instagram username (without @)
            
        Returns:
            Dict with profile data or None if failed
        """
        # Clean username
        username = username.replace('@', '').strip()
        
        url = f"{self.base_url}/{username}/"
        
        try:
            async with httpx.AsyncClient(follow_redirects=True, timeout=15) as client:
                response = await client.get(url, headers=self.headers)
                
                if response.status_code != 200:
                    print(f"Failed to fetch profile: HTTP {response.status_code}")
                    return None
                
                html = response.text
                
                # Instagram embeds JSON data in the HTML
                # Look for the shared data script tag
                pattern = r'<script type="application/ld\+json">({.*?})</script>'
                matches = re.findall(pattern, html, re.DOTALL)
                
                if matches:
                    try:
                        data = json.loads(matches[0])
                        return self._parse_ld_json(data, username)
                    except json.JSONDecodeError:
                        pass
                
                # Alternative: Look for window._sharedData
                pattern = r'window\._sharedData = ({.*?});'
                matches = re.findall(pattern, html)
                
                if matches:
                    try:
                        data = json.loads(matches[0])
                        return self._parse_shared_data(data, username)
                    except json.JSONDecodeError:
                        pass
                
                # Fallback: Try to extract from meta tags
                return self._parse_meta_tags(html, username)
                
        except Exception as e:
            print(f"Error scraping Instagram: {e}")
            return None
    
    def _parse_ld_json(self, data: Dict, username: str) -> Dict:
        """Parse JSON-LD structured data"""
        result = {
            "username": username,
            "follower_count": 0,
            "following_count": 0,
            "full_name": "",
            "biography": "",
            "profile_pic_url": "",
            "is_verified": False,
            "is_private": False
        }
        
        if "interactionStatistic" in data:
            for stat in data.get("interactionStatistic", []):
                if stat.get("interactionType") == "http://schema.org/FollowAction":
                    result["follower_count"] = int(stat.get("userInteractionCount", 0))
        
        result["full_name"] = data.get("name", "")
        result["biography"] = data.get("description", "")
        result["profile_pic_url"] = data.get("image", "")
        
        return result
    
    def _parse_shared_data(self, data: Dict, username: str) -> Dict:
        """Parse window._sharedData format"""
        result = {
            "username": username,
            "follower_count": 0,
            "following_count": 0,
            "full_name": "",
            "biography": "",
            "profile_pic_url": "",
            "is_verified": False,
            "is_private": False
        }
        
        try:
            user_data = data["entry_data"]["ProfilePage"][0]["graphql"]["user"]
            
            result["follower_count"] = user_data.get("edge_followed_by", {}).get("count", 0)
            result["following_count"] = user_data.get("edge_follow", {}).get("count", 0)
            result["full_name"] = user_data.get("full_name", "")
            result["biography"] = user_data.get("biography", "")
            result["profile_pic_url"] = user_data.get("profile_pic_url_hd", "")
            result["is_verified"] = user_data.get("is_verified", False)
            result["is_private"] = user_data.get("is_private", False)
            
        except (KeyError, IndexError, TypeError):
            pass
        
        return result
    
    def _parse_meta_tags(self, html: str, username: str) -> Dict:
        """Fallback: Parse meta tags for basic info"""
        result = {
            "username": username,
            "follower_count": 0,
            "following_count": 0,
            "full_name": "",
            "biography": "",
            "profile_pic_url": "",
            "is_verified": False,
            "is_private": False
        }
        
        # Try to extract follower count from meta description
        desc_pattern = r'<meta property="og:description" content="([^"]*)"'
        desc_match = re.search(desc_pattern, html)
        
        if desc_match:
            description = desc_match.group(1)
            # Format: "123K Followers, 456 Following, 789 Posts"
            followers_pattern = r'([\d,\.]+[KMB]?)\s+Followers'
            followers_match = re.search(followers_pattern, description, re.IGNORECASE)
            
            if followers_match:
                followers_str = followers_match.group(1)
                result["follower_count"] = self._parse_count(followers_str)
            
            # Extract following count
            following_pattern = r'([\d,\.]+[KMB]?)\s+Following'
            following_match = re.search(following_pattern, description, re.IGNORECASE)
            
            if following_match:
                following_str = following_match.group(1)
                result["following_count"] = self._parse_count(following_str)
        
        # Extract profile name
        title_pattern = r'<meta property="og:title" content="([^"]*)"'
        title_match = re.search(title_pattern, html)
        
        if title_match:
            title = title_match.group(1)
            # Format: "Name (@username) • Instagram photos and videos"
            name_pattern = r'^([^(]+)'
            name_match = re.search(name_pattern, title)
            if name_match:
                result["full_name"] = name_match.group(1).strip()
        
        return result
    
    def _parse_count(self, count_str: str) -> int:
        """Convert follower count string to integer (e.g., '1.2M' -> 1200000)"""
        count_str = count_str.replace(',', '').strip()
        
        multipliers = {
            'K': 1000,
            'M': 1000000,
            'B': 1000000000
        }
        
        for suffix, multiplier in multipliers.items():
            if count_str.endswith(suffix):
                try:
                    number = float(count_str[:-1])
                    return int(number * multiplier)
                except ValueError:
                    return 0
        
        try:
            return int(float(count_str))
        except ValueError:
            return 0


# Test function
async def test_scraper():
    scraper = InstagramScraper()
    
    test_usernames = ["cristiano", "leomessi", "_sakthiii_.__"]
    
    for username in test_usernames:
        print(f"\n{'='*60}")
        print(f"Testing: @{username}")
        print('='*60)
        
        data = await scraper.get_profile_data(username)
        
        if data:
            print(f"✅ Success!")
            print(f"   Username: {data['username']}")
            print(f"   Full Name: {data['full_name']}")
            print(f"   Followers: {data['follower_count']:,}")
            print(f"   Following: {data['following_count']:,}")
            print(f"   Verified: {data['is_verified']}")
            print(f"   Private: {data['is_private']}")
        else:
            print(f"❌ Failed to fetch data")


if __name__ == "__main__":
    import asyncio
    asyncio.run(test_scraper())
