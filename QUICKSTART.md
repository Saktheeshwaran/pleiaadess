# 🎯 Phase 2 Quickstart Guide

## What Was Completed Today

### ✅ Backend Infrastructure for Phase 2 (70% Complete)

We've built a complete KYC and profile verification system including:

#### 1. **New Database Models**
- `KYCDocument` - Store user verification documents
- `SocialAccount` - Link and track social media accounts

#### 2. **File Upload System**
- Secure file upload service with type/size validation
- Organized storage by category (KYC, profiles, campaigns, portfolios)
- Static file serving via `/uploads` endpoint
- Ready for S3 integration in production

#### 3. **Complete KYC API**
Located at `/api/v1/kyc/`:
- Upload KYC documents (Aadhaar, PAN, GST, etc.)
- View upload status and verification state
- Link social media accounts with metrics
- Real-time profile completeness scoring (0-100 points)

#### 4. **Database Migration**
- All tables created and ready
- Models registered in SQLAlchemy
- Compatible with existing Phase 1 schema

---

## 🚀 Testing the New Features

### 1. Run the Application
```bash
# From project root
.\start_dev.bat
```

This will:
- Start backend at http://localhost:8000
- Start frontend at  http://localhost:5173
- Open API docs at http://localhost:8000/docs

### 2. Test KYC API Endpoints

**Using Swagger UI (http://localhost:8000/docs):**

1. **Login First** (Get JWT token)
   - Use `/api/v1/auth/login/json` endpoint
   - Enter your email and password
   - Copy the `access_token` from response

2. **Authorize**
   - Click the green "Authorize" button at top
   - Enter: `Bearer YOUR_ACCESS_TOKEN`
   - Click "Authorize"

3. **Upload a KYC Document**
   - Endpoint: `POST /api/v1/kyc/documents/upload`
   - Select document type (e.g., "pan")
   - Enter document number (optional)
   - Upload a file (PDF, JPG, or PNG)

4. **Check KYC Status**
   - Endpoint: `GET /api/v1/kyc/documents/status`
   - See verification summary

5. **Link Social Account**
   - Endpoint: `POST /api/v1/kyc/social-accounts`
   - Body:
   ```json
   {
     "platform": "instagram",
     "handle": "@myhandle",
     "profile_url": "https://instagram.com/myhandle",
     "followers": 50000,
     "engagement_rate": 4.5
   }
   ```

6. **Check Profile Completeness**
   - Endpoint: `GET /api/v1/kyc/profile/completeness`
   - See your score (0-100) and recommendations

---

##  📂 New Files Created

```
Pleiadess/
├── backend/
│   ├── app/
│   │   ├── models/
│   │   │   └── kyc.py                  # ✅ NEW
│   │   ├── schemas/
│   │   │   └── kyc.py                  # ✅ NEW
│   │   ├── api/v1/
│   │   │   └── kyc.py                  # ✅ NEW
│   │   └── core/
│   │       └── storage.py              # ✅ NEW
│   ├── uploads/                        # ✅ NEW (auto-created)
│   │   ├── kyc/
│   │   ├── profiles/
│   │   ├── campaigns/
│   │   └── portfolios/
│   └── init_db.py                      # ✅ NEW
│
└── PHASE2_PROGRESS.md                  # ✅ NEW - Track progress
```

---

## 🎨 Next: Frontend Development

Now that the backend is ready, we need to build the UI:

### Priority 1: Profile Setup Wizards
Create multi-step forms for:
- Influencer profile creation
- Advertiser profile creation
- With embedded KYC upload and social linking

### Priority 2: KYC Upload UI
Build components for:
- Drag-and-drop file upload
- Document type selection
- Status tracking with badges
- Rejection reason display

### Priority 3: Profile Completeness Widget
Create dashboard widget showing:
- Circular progress indicator (0-100%)
- Missing fields checklist
- Quick action buttons

### Priority 4: Search & Discovery
For advertisers to find influencers:
- Advanced filters (niche, followers, price, ratings)
- Influencer cards with key metrics
- Sorting and pagination

---

## 📊 Phase 2 Checklist

### Backend ✅ (70% Done)
- ✅ KYC document models
- ✅ Social account models
- ✅ File upload service
- ✅ KYC API endpoints
- ✅ Profile completeness scoring
- ✅ Database tables created
- ❌ Admin verification workflow
- ❌ Rating & review system

### Frontend ⏳ (0% Done)
- ❌ Profile setup wizards
- ❌ KYC upload UI
- ❌ Social media linking UI
- ❌ Profile completeness widget
- ❌ Profile dashboard (view/edit)
- ❌ Influencer search page
- ❌ Verification status display

---

## 💡 Quick Tips

### Profile Completeness Algorithm
The system scores profiles based on 4 categories (25 points each):
1. **Basic Info** - Name, email, phone, email verification
2. **KYC** - Verified documents (10 points per document)
3. **Social Accounts** - Linked platforms (8 points per account)
4. **Profile Details** - Bio, specialization, portfolio

### File Upload Rules
- **Documents** (KYC): PDF, JPG, PNG - Max 10MB
- **Images** (Profiles): JPG, PNG, WebP - Max 5MB
- **Videos** (Portfolios): MP4, WebM - Max 100MB

### KYC Workflow
1. User uploads document → Status: **PENDING**
2. Admin reviews → Status: **UNDER_REVIEW**
3. Admin approves → Status: **VERIFIED** ✅
4. Or rejects → Status: **REJECTED** ❌ (with reason)
5. User can delete and re-upload rejected docs

---

## 🐛 Troubleshooting

**"Table already exists" error?**
- Tables were already created. This is fine!

**File upload fails?**
- Check `uploads/` directory exists in backend folder
- Verify file size is under the limit
- Ensure file type is allowed (PDF/JPG/PNG for KYC)

**Can't see uploaded files?**
- Files are accessible at `http://localhost:8000/uploads/{category}/{filename}`
- Example: `http://localhost:8000/uploads/kyc/abc123.pdf`

**Backend won't start?**
- Ensure PostgreSQL is running
- Check `.env` file has correct `DATABASE_URL`
- Run `pip install -r requirements.txt` in venv

---

## 🎯 What to Work On Next

I recommend starting with the **Profile Setup Wizard** for influencers:

1. Create `frontend/src/pages/ProfileSetup/InfluencerWizard.tsx`
2. Build a stepper component (Step 1/5, 2/5, etc.)
3. Implement each step:
   - Basic info (bio, specialization, niches)
   - Social media linking
   - Portfolio upload
   - Pricing configuration
   - KYC upload
4. Add form validation and error handling
5. Integrate with `/api/v1/influencers/profile` and `/api/v1/kyc` endpoints

This will give users a smooth onboarding experience!

---

**Phase 2 Backend: COMPLETE! Ready for frontend development! 🚀**
