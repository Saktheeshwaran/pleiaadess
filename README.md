# 🚀 Pleiadess

A comprehensive hybrid platform connecting advertisers with influencers for campaign management, payments, and dispute resolution.

## 🌟 Features Implemented (Phase 1)

### ✅ Core Infrastructure & Authentication
- **Backend (FastAPI + Python)**
  - JWT-based authentication system
  - User registration & login (OAuth2 compatible)
  - 2FA (Two-Factor Authentication) with TOTP
  - Role-based access control (Influencer, Advertiser, Admin)
  - Password hashing with bcrypt
  - PostgreSQL database with SQLAlchemy ORM
  - RESTful API with automatic OpenAPI documentation

- **Frontend (React + TypeScript + Vite)**
  - Modern, responsive UI with custom design system
  - Multi-language support (English, Hindi, Tamil) with react-i18next
  - Dark/Light mode support
  - Protected routing with React Router
  - Global state management with Zustand
  - Toast notifications for user feedback
  - Glassmorphism and gradient design elements

### 🎯 User Roles Implemented
- **Influencers**: Can create profiles, manage campaigns, track earnings
- **Advertisers**: Can search influencers, create campaigns, track budgets
- Profile management for both roles

## 🛠️ Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.11+)
- **Database**: PostgreSQL with SQLAlchemy ORM
- **Authentication**: JWT tokens with python-jose
- **Password Security**: bcrypt via passlib
- **2FA**: pyotp (TOTP) with QR code generation
- **API Documentation**: Auto-generated OpenAPI/Swagger

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router DOM
- **State Management**: Zustand
- **HTTP Client**: Axios
- **i18n**: react-i18next
- **Notifications**: react-hot-toast
- **Styling**: Custom CSS with CSS Variables

### Planned Integrations
- **Payments**: Stripe, Razorpay, PayPal, UPI
- **Cache**: Redis
- **Task Queue**: Celery
- **Social APIs**: Instagram, YouTube, TikTok

## 📁 Project Structure

```
Pleiadess/
├── backend/              # FastAPI application
│   ├── app/
│   │   ├── api/         # API routes
│   │   │   └── v1/      # API version 1
│   │   │       ├── auth.py         # Authentication endpoints
│   │   │       ├── users.py        # User management
│   │   │       ├── influencers.py  # Influencer profiles
│   │   │       └── advertisers.py  # Advertiser profiles
│   │   ├── core/        # Core functionality
│   │   │   ├── config.py    # Configuration
│   │   │   ├── database.py  # Database setup
│   │   │   └── security.py  # Security utilities
│   │   ├── models/      # SQLAlchemy models
│   │   │   └── user.py
│   │   └── schemas/     # Pydantic schemas
│   │       └── user.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/             # React application
│   ├── src/
│   │   ├── pages/       # Page components
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   └── Dashboard.tsx
│   │   ├── services/    # API client
│   │   │   └── api.ts
│   │   ├── store/       # Zustand stores
│   │   │   └── authStore.ts
│   │   ├── types/       # TypeScript types
│   │   │   └── index.ts
│   │   ├── i18n.ts      # i18n configuration
│   │   ├── App.tsx      # Main app component
│   │   └── index.css    # Design system
│   ├── package.json
│   └── .env.example
└── .agent/
    └── workflows/
        └── implementation-plan.md  # Full 7-phase plan
```

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm
- PostgreSQL 14+
- Git

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Create virtual environment (Windows)**
   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables**
   ```bash
   # Copy example env file
   copy .env.example .env
   
   # Edit .env and update:
   # - DATABASE_URL (PostgreSQL connection string)
   # - SECRET_KEY (generate a secure random string)
   ```

5. **Create database**
   ```bash
   # In PostgreSQL, create database:
   # CREATE DATABASE pleidess_db;
   ```

6. **Run database migrations**
   ```bash
   # Create tables (run Python in the backend directory)
   python -c "from app.core.database import Base, engine; from app.models.user import *; Base.metadata.create_all(bind=engine)"
   ```

7. **Start the backend server**
   ```bash
   uvicorn app.main:app --reload
   # Server runs at: http://localhost:8000
   # API docs: http://localhost:8000/docs
   ```

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Copy example env file
   copy .env.example .env
   
   # Verify VITE_API_URL points to backend:
   # VITE_API_URL=http://localhost:8000/api/v1
   ```

4. **Start the development server**
   ```bash
   npm run dev
   # Server runs at: http://localhost:5173
   ```

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

## 📋 Environment Variables

### Backend `.env`
```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD_HERE@localhost:5432/pleidess_db
SECRET_KEY=your-super-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
```

### Frontend `.env`
```env
VITE_API_URL=http://localhost:8000/api/v1
```

## 🎨 Features Showcase

### Authentication
- ✅ User registration with role selection (Influencer/Advertiser)
- ✅ Secure login with JWT tokens
- ✅ Password validation (min 8 chars, uppercase, lowercase, digit)
- ✅ 2FA with QR code generation
- ✅ Protected routes
- ✅ Persistent sessions

### Multi-language Support
- ✅ English (en)
- ✅ Hindi (hi - हिंदी)
- ✅ Tamil (ta - தமிழ்)
- ✅ Dynamic language switching
- ✅ Persistent language preference

### UI/UX
- ✅ Modern gradient backgrounds with animated orbs
- ✅ Glassmorphism effects
- ✅ Smooth animations and transitions
- ✅ Dark/Light mode ready
- ✅ Fully responsive design
- ✅ Toast notifications

## 🔄 Development Workflow

1. **Start Backend**
   ```bash
   cd backend
   venv\Scripts\activate
   uvicorn app.main:app --reload
   ```

2. **Start Frontend (new terminal)**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Access Application**
   - Open http://localhost:5173
   - Register as Influencer or Advertiser
   - Explore the dashboard

## 📅 Roadmap

See `.agent/workflows/implementation-plan.md` for the complete 7-phase implementation plan.

### Upcoming Phases
- **Phase 2**: User Profiles & KYC/Verification
- **Phase 3**: Campaign Management
- **Phase 4**: Finance & Payment System
- **Phase 5**: Complaint & Dispute Resolution
- **Phase 6**: Advanced Features (AI matching, gamification)
- **Phase 7**: Mobile App & Polish

## 🤝 Contributing

This is a private project. Contact the development team for contribution guidelines.

## 📄 License

Proprietary - All Rights Reserved

