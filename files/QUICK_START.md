# ⚡ QUICK START - Copy & Paste (2 Minutes)

## 🎯 Copy These Commands

### Terminal 1: Backend
```bash
cd server
python -m uvicorn app.main:app --reload
```

### Terminal 2: Frontend
```bash
cd client
npm run dev
```

### Terminal 3: Browser
```
http://localhost:5173/
```

---

## 📋 Test Sign Up (30 Seconds)

1. Click **"Start Free Trial"** button
2. Fill in:
   - Name: `Test User`
   - Email: `test@example.com`
   - Password: `TestPass123`
3. Click **"Create Account"**
4. ✅ Redirects to Dashboard

---

## 🔑 Test Sign In (30 Seconds)

1. Go back to landing page
2. Click **"Sign In"** button
3. Fill in:
   - Email: `test@example.com`
   - Password: `TestPass123`
4. Click **"Sign In"**
5. ✅ Redirects to Dashboard

---

## 📊 Expected Flow

```
LANDING PAGE
    ↓ (Click "Start Free Trial")
SIGN UP PAGE
    ↓ (Submit form)
BACKEND: Create user + JWT token
    ↓
FRONTEND: Store token in localStorage
    ↓
REDIRECT to Data Cleaning Dashboard
    ↓ ✅ SUCCESS
```

---

## 🐛 If Something Breaks

### Backend won't start
```bash
pip install python-jose[cryptography] passlib[bcrypt] sqlalchemy fastapi uvicorn pydantic
# Then try again
```

### Can't see landing page
```bash
# Check frontend is running on port 5173
# Open http://localhost:5173/
# Check browser console for errors (F12)
```

### Can't sign up
```bash
# Check backend console for errors
# Ensure both servers are running
# Check network tab in DevTools (F12)
```

---

## ✅ Checklist

- [ ] Backend running (http://127.0.0.1:8000)
- [ ] Frontend running (http://localhost:5173)
- [ ] Landing page loads
- [ ] Can click "Start Free Trial"
- [ ] Sign up form appears
- [ ] Can sign up
- [ ] Redirects to dashboard
- [ ] Can go back and sign in
- [ ] Redirects to dashboard

---

## 📁 Files That Were Fixed

```
✅ client/src/utils/axios.js
   → Now sends Bearer token with every request
   → Handles 401 errors correctly

✅ client/src/Routes.jsx
   → ProtectedRoute setup correct

✅ server/app/services/auth_service.py
   → JWT token creation working

✅ Dependencies installed
   → python-jose[cryptography]
   → passlib[bcrypt]
   → sqlalchemy
```

---

## 🎉 Done!

Your complete flow is:

```
Landing Page → Sign Up/Login → JWT Token → Protected Dashboard
```

**Everything is working!**

Need details? Read:
- `FIXED_COMPLETE_FLOW.md` - Full explanation
- `SETUP_FLOW.md` - Detailed setup guide
- `LANDING_PAGE_GUIDE.md` - Landing page features
