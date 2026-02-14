# Creator Dashboard Not Showing - Troubleshooting Guide

## Issue
After signing up as a creator, the dashboard is not showing.

## Possible Causes & Solutions

### 1. Database Migration Not Run (Most Likely)

**Problem:** The OAuth fields (`oauth_provider`, `oauth_provider_id`) were added to the User model but the database hasn't been migrated.

**Solution:**
```bash
cd backend
alembic revision --autogenerate -m "Add OAuth fields to User model"
alembic upgrade head
```

Then restart the backend server.

---

### 2. Registration Hanging or Failing

**Test the registration endpoint:**
```bash
cd backend
python test_creator_registration.py
```

This will show if registration is working and what data is returned.

---

### 3. Frontend Not Receiving User Data

**Check browser console:**
1. Open browser DevTools (F12)
2. Go to Console tab
3. Try to register
4. Look for errors

**Check Network tab:**
1. Open DevTools → Network tab
2. Try to register
3. Look for the `/api/v1/auth/register` request
4. Check if it returns 200 OK
5. Check the response data

---

### 4. Auth Store Not Updating

**Check localStorage:**
1. Open DevTools → Application tab
2. Look at Local Storage
3. Check if `access_token` and `user` are stored after registration

**Manual test:**
```javascript
// In browser console after registration
console.log(localStorage.getItem('access_token'));
console.log(localStorage.getItem('user'));
```

---

### 5. Dashboard Route Protection

**Check if user is authenticated:**
The Dashboard component checks:
- `authStore.isAuthenticated`
- `localStorage.getItem('access_token')`

If neither is true, it redirects to `/login`.

---

## Step-by-Step Debugging

### Step 1: Check Backend is Running
```bash
curl http://localhost:8000/api/v1/auth/register
```
Should return method not allowed (POST required), not connection error.

### Step 2: Test Registration API Directly
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "YourSecurePassword123!",
    "full_name": "Test User",
    "role": "influencer",
    "preferred_language": "en"
  }'
```

Should return:
```json
{
  "access_token": "...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "test@example.com",
    "role": "influencer",
    ...
  }
}
```

### Step 3: Check Database
```bash
cd backend
python
```

```python
from app.core.database import SessionLocal
from app.models.user import User

db = SessionLocal()
users = db.query(User).all()
for user in users:
    print(f"ID: {user.id}, Email: {user.email}, Role: {user.role}")
```

### Step 4: Test Frontend Registration

1. Open http://localhost:5173/register
2. Open DevTools (F12)
3. Go to Network tab
4. Fill in registration form
5. Click "Create Account"
6. Watch the network request

**Expected:**
- POST to `/api/v1/auth/register`
- Status: 201 Created
- Response includes `access_token` and `user`

**If it fails:**
- Check the error message
- Check backend logs: `backend/server_log.txt`

### Step 5: Check Dashboard Access

After successful registration:
```javascript
// In browser console
const token = localStorage.getItem('access_token');
fetch('http://localhost:8000/api/v1/users/me', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(data => console.log(data));
```

Should return user data.

---

## Quick Fix Options

### Option 1: Run Database Migration (Recommended)
```bash
cd backend
alembic revision --autogenerate -m "Add OAuth fields"
alembic upgrade head
# Restart backend
```

### Option 2: Recreate Database
```bash
cd backend
# Backup first!
rm miai.db
python init_db.py
# Restart backend
```

### Option 3: Remove OAuth Fields Temporarily
If you don't need OAuth right now:

1. Edit `backend/app/models/user.py`
2. Comment out OAuth fields:
```python
# oauth_provider = Column(String, nullable=True)
# oauth_provider_id = Column(String, nullable=True)
```
3. Restart backend

---

## Common Error Messages

### "Unable to load user data"
- Token is invalid or expired
- User not found in database
- Database connection issue

**Fix:** Clear localStorage and try again
```javascript
localStorage.clear();
```

### "Could not validate credentials"
- Token is malformed
- Token secret mismatch
- Token expired

**Fix:** Check backend SECRET_KEY in .env

### Registration hangs/no response
- Backend not running
- Database locked
- Migration needed

**Fix:** Check backend logs, run migration

---

## Testing Checklist

- [ ] Backend server is running (port 8000)
- [ ] Frontend server is running (port 5173)
- [ ] Database file exists (`backend/miai.db`)
- [ ] Database migrations are up to date
- [ ] Can access http://localhost:5173/register
- [ ] Can access http://localhost:8000/docs (API docs)
- [ ] Registration form loads correctly
- [ ] Can fill in all fields
- [ ] Submit button works
- [ ] Network request succeeds (201)
- [ ] Token is stored in localStorage
- [ ] User is stored in localStorage
- [ ] Dashboard loads after registration

---

## Expected Flow

1. User fills registration form
2. Frontend calls `/api/v1/auth/register`
3. Backend creates user in database
4. Backend returns token + user data
5. Frontend stores token in localStorage
6. Frontend stores user in authStore
7. Frontend navigates to `/dashboard`
8. Dashboard checks authentication
9. Dashboard loads user data
10. Dashboard displays creator view

---

## If Still Not Working

1. **Clear all data:**
```javascript
localStorage.clear();
sessionStorage.clear();
```

2. **Hard refresh:** Ctrl+Shift+R

3. **Check backend logs:**
```bash
Get-Content backend\server_log.txt -Tail 100
```

4. **Try with a different email**

5. **Check if database has the user:**
```bash
cd backend
python
>>> from app.core.database import SessionLocal
>>> from app.models.user import User
>>> db = SessionLocal()
>>> user = db.query(User).filter(User.email == "your-email@example.com").first()
>>> print(user.id, user.role, user.email)
```

---

## Contact Support

If none of these solutions work, provide:
1. Browser console errors
2. Network tab screenshot
3. Backend log output
4. Database query results

---

**Most likely fix: Run the database migration for OAuth fields!**
