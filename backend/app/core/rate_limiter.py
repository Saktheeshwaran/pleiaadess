"""
Rate Limiting Middleware for API Security
Prevents brute force attacks and API abuse
"""
from fastapi import Request, HTTPException, status
from collections import defaultdict
from datetime import datetime, timedelta
import asyncio

class RateLimiter:
    """Simple in-memory rate limiter"""
    
    def __init__(self):
        self.requests = defaultdict(list)
        self.lock = asyncio.Lock()
    
    async def is_rate_limited(
        self, 
        key: str, 
        max_requests: int = 10, 
        window_seconds: int = 60
    ) -> bool:
        """Check if a key has exceeded rate limit"""
        async with self.lock:
            now = datetime.utcnow()
            window_start = now - timedelta(seconds=window_seconds)
            
            # Clean old requests
            self.requests[key] = [
                req_time for req_time in self.requests[key]
                if req_time > window_start
            ]
            
            # Check limit
            if len(self.requests[key]) >= max_requests:
                return True
            
            # Add current request
            self.requests[key].append(now)
            return False
    
    async def get_remaining(self, key: str, max_requests: int = 10, window_seconds: int = 60) -> int:
        """Get remaining requests allowed"""
        async with self.lock:
            now = datetime.utcnow()
            window_start = now - timedelta(seconds=window_seconds)
            
            valid_requests = [
                req_time for req_time in self.requests[key]
                if req_time > window_start
            ]
            
            return max(0, max_requests - len(valid_requests))


# Global rate limiter instance
rate_limiter = RateLimiter()


# Rate limit configurations
RATE_LIMITS = {
    "login": {"max_requests": 5, "window_seconds": 60},      # 5 attempts per minute
    "register": {"max_requests": 3, "window_seconds": 300},  # 3 registrations per 5 min
    "forgot_password": {"max_requests": 3, "window_seconds": 300},
    "api_general": {"max_requests": 100, "window_seconds": 60},  # 100 requests per minute
    "campaign_apply": {"max_requests": 10, "window_seconds": 3600},  # 10 applications per hour
}


async def check_rate_limit(request: Request, endpoint_type: str = "api_general"):
    """Middleware function to check rate limits"""
    # Get client IP
    client_ip = request.client.host if request.client else "unknown"
    key = f"{endpoint_type}:{client_ip}"
    
    config = RATE_LIMITS.get(endpoint_type, RATE_LIMITS["api_general"])
    
    if await rate_limiter.is_rate_limited(
        key, 
        config["max_requests"], 
        config["window_seconds"]
    ):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Too many requests. Please try again in {config['window_seconds']} seconds.",
            headers={"Retry-After": str(config["window_seconds"])}
        )
