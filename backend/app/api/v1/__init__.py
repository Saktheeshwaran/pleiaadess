from fastapi import APIRouter
from app.api.v1 import auth, users, influencers, advertisers, kyc, admin, reviews, campaigns, payments, oauth, escrow, social, upload

api_router = APIRouter()

# Include all route modules
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(oauth.router, prefix="/auth", tags=["OAuth"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(influencers.router, prefix="/influencers", tags=["Influencers"])
api_router.include_router(advertisers.router, prefix="/advertisers", tags=["Advertisers"])
api_router.include_router(kyc.router, prefix="/kyc", tags=["KYC & Verification"])
api_router.include_router(upload.router, prefix="/upload", tags=["File Upload"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin"])
api_router.include_router(reviews.router, prefix="", tags=["Reviews & Ratings"])
api_router.include_router(campaigns.router, prefix="", tags=["Campaigns"])
api_router.include_router(payments.router, prefix="", tags=["Payments & Wallet"])
api_router.include_router(escrow.router, prefix="", tags=["Escrow & Disputes"])
api_router.include_router(social.router, prefix="/social", tags=["Social Media"])

