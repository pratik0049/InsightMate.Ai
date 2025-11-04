# 🚀 InsightMate AI - Complete Setup & Flow Guide

## 📋 The Complete User Flow

```
1. User Opens Website
   ↓
2. Landing Page (http://localhost:5173/)
   ├─ Header with Navigation
   ├─ Hero Section with Logo & CTA Buttons
   ├─ Features Showcase
   ├─ How It Works (4-step tutorial)
   ├─ Contact Section
   └─ Footer
   ↓
3. User Clicks "Sign Up" or "Register" Button
   ↓
4. Sign Up Page (http://localhost:5173/signup)
   ├─ Enter Full Name
   ├─ Enter Email
   ├─ Create Password
   └─ Submit Registration
   ↓
5. Backend Creates Account
   ├─ Hash Password with Bcrypt
   ├─ Store in SQLite Database
   ├─ Generate JWT Token
   └─ Return Token to Frontend
   ↓
6. Frontend Stores Token
   ├─ Save to localStorage
   └─ Save user info to localStorage
   ↓
7. Automatic Redirect
   └─ Navigate to http://localhost:5173/data-cleaning-interface
   ↓
8. Protected Route Check
   ├─ Read token from localStorage
   ├─ Verify token with Backend ✅
   └─ Allow Access to Dashboard
   ↓
9. User in Data Cleaning Dashboard
   ✅ SUCCESS - Fully Authenticated!
```

## 🔧 Setup Instructions

### Step 1: Install Backend Dependencies
```bash
cd server
python -m pip install --upgrade pip
pip install python-jose[cryptography] passlib[bcrypt] sqlalchemy fastapi uvicorn pydantic pydantic[email]
```

### Step 2: Start Backend Server
```bash
cd server
python -m uvicorn app.main:app --reload
```

**Expected Output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

### Step 3: Start Frontend Server (New Terminal)
```bash
cd client
npm run dev
```

**Expected Output:**
```
VITE v... ready in ... ms

➜  Local:   http://localhost:5173/
```

### Step 4: Test in Browser

#### Test Registration Flow:
1. Go to **http://localhost:5173/**
2. You should see the **Landing Page** with:
   - Logo at top
   - Hero section with "InsightMate AI"
   - "Start Free Trial" and "Sign In" buttons
   - Features showcase
   - How It Works section
   - Contact form
   - Footer

3. Click **"Start Free Trial"** button (or "Register")
4. Fill in the Sign Up form:
   - Full Name: `John Doe`
   - Email: `john@example.com`
   - Password: `Password123`
   - Confirm Password: `Password123`
5. Click **"Create Account"**
6. You should be **redirected to Data Cleaning Interface** ✅

#### Test Login Flow:
1. Go to **http://localhost:5173/**
2. Click **"Sign In"** button
3. Fill in:
   - Email: `john@example.com`
   - Password: `Password123`
4. Click **"Sign In"**
5. You should be **redirected to Data Cleaning Interface** ✅

## 🔑 JWT Token Flow

### Token Generation (Backend)
```python
# When user registers or logs in:
token = create_access_token(data={"sub": user.email})
# Returns: "eyJhbGciOiJIUzI1NiIs..."
```

### Token Storage (Frontend)
```javascript
// After successful registration/login:
localStorage.setItem('token', response.data.access_token);
```

### Token Usage (Frontend)
```javascript
// Axios automatically adds token to all requests:
// Headers: Authorization: Bearer <token>
```

### Token Verification (Backend)
```python
# For protected routes, backend verifies:
# 1. Token exists in Authorization header
# 2. Token is valid (not expired)
# 3. Token signature matches
# 4. User exists in database
```

## 📁 Files Modified/Created

### Frontend (Client)
```
✅ client/src/Routes.jsx
   - Added ProtectedRoute component
   - Routes: / (Landing), /signup, /signin
   - Protected routes for dashboards

✅ client/src/pages/landing/index.jsx (662 lines)
   - Complete landing page with all sections
   - ProjectLogo component with animations
   - All CTAs and navigation

✅ client/src/pages/signup/index.jsx
   - Sign up form with validation
   - Password hashing (backend)
   - Auto-redirect to dashboard

✅ client/src/pages/signin/index.jsx
   - Sign in form
   - Email/password validation
   - Token generation
   - Auto-redirect to dashboard

✅ client/src/utils/axios.js (UPDATED)
   - ⭐ NEW: Automatically adds Bearer token to requests
   - ⭐ NEW: Handles 401 errors by clearing token and redirecting to signin
```

### Backend (Server)
```
✅ server/app/routers/auth.py (90 lines)
   - POST /api/auth/register
   - POST /api/auth/login
   - POST /api/auth/verify-token

✅ server/app/services/auth_service.py (100 lines)
   - User registration logic
   - User authentication logic
   - JWT token creation
   - Password hashing

✅ server/app/models/user_model.py (50 lines)
   - User database model
   - Password hashing methods
   - Timestamps and metadata

✅ server/app/schemas/auth_schemas.py (80 lines)
   - Pydantic validation schemas
   - Request/response models

✅ server/app/database.py (50 lines)
   - SQLAlchemy ORM setup
   - Database session management
   - Auto table initialization

✅ server/app/main.py (UPDATED)
   - Added auth router
   - Added lifespan handler for database init
```

## ✅ Verification Checklist

### Backend
- [ ] Dependencies installed (`python-jose`, `passlib`, `sqlalchemy`)
- [ ] Backend running on http://127.0.0.1:8000
- [ ] No import errors in console
- [ ] Database initialized (chroma_db/chroma.sqlite3)

### Frontend
- [ ] Frontend running on http://localhost:5173
- [ ] Landing page displays correctly
- [ ] Logo visible with animations
- [ ] All buttons clickable

### Authentication
- [ ] Can sign up with new account
- [ ] Can sign in with existing account
- [ ] Token appears in localStorage after login
- [ ] Can access protected routes after login
- [ ] Redirects to signin if token missing/expired

### API Communication
- [ ] No CORS errors in console
- [ ] API Base URL logs correctly
- [ ] Requests include Authorization header with Bearer token
- [ ] Backend accepts token and verifies it

## 🐛 Troubleshooting

### Issue: "Cannot connect to server"
**Solution:** 
- Ensure backend is running: `python -m uvicorn app.main:app --reload`
- Check backend URL in browser console (should be http://127.0.0.1:8000)

### Issue: "ModuleNotFoundError: No module named 'jose'"
**Solution:**
```bash
pip install python-jose[cryptography]
```

### Issue: "Invalid email or password" on login
**Solution:**
- Ensure account was created first via sign up
- Check database has user (server/chroma_db/chroma.sqlite3)

### Issue: Token not being sent in requests
**Solution:**
- Check browser DevTools Network tab
- Request headers should include: `Authorization: Bearer <token>`
- If not present, axios interceptor not working
- Check `client/src/utils/axios.js` has bearer token code

### Issue: 401 Unauthorized on protected routes
**Solution:**
- Token may have expired (30 days expiration)
- Clear localStorage and sign in again
- Check backend is verifying tokens correctly

## 🎯 Key URLs

```
Frontend:
- Landing Page:        http://localhost:5173/
- Sign Up:             http://localhost:5173/signup
- Sign In:             http://localhost:5173/signin
- Dashboard (Protected): http://localhost:5173/data-cleaning-interface

Backend:
- API Base:            http://127.0.0.1:8000
- Register:            POST http://127.0.0.1:8000/api/auth/register
- Login:               POST http://127.0.0.1:8000/api/auth/login
- Verify Token:        POST http://127.0.0.1:8000/api/auth/verify-token
```

## 📊 Database Schema

### User Table
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  email VARCHAR UNIQUE,
  full_name VARCHAR,
  hashed_password VARCHAR,
  is_active BOOLEAN DEFAULT TRUE,
  is_verified BOOLEAN DEFAULT FALSE,
  created_at DATETIME,
  updated_at DATETIME
);
```

## 🎉 Success Indicators

✅ Landing page loads without errors  
✅ Can create new account via sign up  
✅ Can log in with credentials  
✅ Token stored in localStorage  
✅ Redirects to data-cleaning-interface  
✅ Can access protected routes  
✅ All animations working smoothly  
✅ No console errors  

**If all above are checked: You're ready for production! 🚀**

## 📞 Quick Reference

**Dependencies installed:**
```bash
pip install python-jose[cryptography] passlib[bcrypt] sqlalchemy fastapi uvicorn pydantic
```

**Start Backend:**
```bash
cd server && python -m uvicorn app.main:app --reload
```

**Start Frontend:**
```bash
cd client && npm run dev
```

**Test Flow:**
1. Open http://localhost:5173/
2. Click "Sign Up"
3. Create account
4. Should redirect to /data-cleaning-interface
5. ✅ Done!

---

**Status:** ✅ Complete & Ready  
**Last Updated:** October 29, 2025  
**Flow:** Landing → SignUp → Login → Protected Routes ✅
