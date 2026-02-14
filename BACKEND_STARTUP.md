# How to Run Pleiadess Backend Server

## Quick Start

### Start Backend Server
```powershell
cd c:\pleiadess\pleiadessfinal-aws-2-main\pleiadessfinal-aws-2-main\pleiadess-productionv1-main\miai-main\backend
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at: `http://localhost:8000`

### Start Frontend (Already Running)
The frontend is already running on port 5173. If you need to restart it:
```powershell
cd c:\pleiadess\pleiadessfinal-aws-2-main\pleiadessfinal-aws-2-main\pleiadess-productionv1-main\miai-main\frontend
npm run dev
```

The frontend will be available at: `http://localhost:5173`

## Verify Backend is Running

### Option 1: Check in Browser
Open: `http://localhost:8000/health`

You should see:
```json
{"status": "healthy"}
```

### Option 2: Check API Documentation
Open: `http://localhost:8000/api/v1/docs`

This will show the interactive API documentation (Swagger UI).

## Test Social Media APIs

### Test Instagram API
```powershell
cd backend
python test_fetch_profile.py
```

### Test YouTube API
```powershell
cd backend
python test_youtube_api.py
```

## Troubleshooting

### Backend won't start
1. Check if port 8000 is already in use:
   ```powershell
   netstat -ano | findstr :8000
   ```

2. If port is in use, kill the process or use a different port:
   ```powershell
   python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
   ```

### Frontend can't connect to backend
1. Verify backend is running (see "Verify Backend is Running" above)
2. Check CORS settings in `backend/app/main.py` (already configured correctly)
3. Check frontend environment variable in `frontend/.env` or `frontend/.env.local`

### API Keys Not Working

#### YouTube API
- Ensure `YOUTUBE_API_KEY` is set in `backend/.env`
- Verify YouTube Data API v3 is enabled in Google Cloud Console
- Current key: `YOUR_YOUTUBE_API_KEY`

#### Instagram API (Apify)
- Ensure `APIFY_API_TOKEN` is set in `backend/.env`
- Current token: `YOUR_APIFY_API_TOKEN`
- Check Apify account quota at: https://console.apify.com/

## Keep Backend Running Permanently

### Option 1: Use Windows Task Scheduler
Create a scheduled task to start the backend on system startup.

### Option 2: Use PM2 (Recommended)
```powershell
# Install PM2 globally
npm install -g pm2

# Start backend with PM2
cd backend
pm2 start "python -m uvicorn app.main:app --host 0.0.0.0 --port 8000" --name pleiadess-backend

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup
```

### Option 3: Docker Container
Create a Docker container that auto-starts the backend (requires Docker setup).

## Current Status

✅ **Backend**: Running on port 8000  
✅ **Frontend**: Running on port 5173  
✅ **Instagram API**: Working via Apify  
✅ **YouTube API**: Working via Google API  

## Next Steps

1. Keep backend server running in a terminal window
2. Open frontend in browser: `http://localhost:5173`
3. Navigate to Social Accounts page
4. Test adding Instagram and YouTube accounts
