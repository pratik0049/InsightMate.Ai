# ⚡ Quick Reference Guide

## 🚀 Getting Started (5 Minutes)

### Terminal 1: Start Backend
```bash
cd server
pip install -r requirements.txt  # First time only
python app/main.py
```
✓ Backend runs at http://localhost:8000

### Terminal 2: Start Frontend
```bash
cd client
npm install  # First time only
npm run dev
```
✓ Frontend runs at http://localhost:5173

### Browser: Test the App
1. Visit http://localhost:5173/
2. Click "Get Started"
3. Fill registration form
4. Click "Create Account"
5. Get redirected to Data Cleaning page ✓

## 📁 Files Created

| File | Purpose |
|------|---------|
| `client/src/pages/landing/index.jsx` | Landing page |
| `client/src/pages/signup/index.jsx` | Registration form |
| `client/src/pages/signin/index.jsx` | Login form |
| `client/src/Routes.jsx` | Updated with auth routes |
| `server/app/models/user_model.py` | User database model |
| `server/app/schemas/auth_schemas.py` | Auth data schemas |
| `server/app/services/auth_service.py` | Auth logic |
| `server/app/routers/auth.py` | Auth API endpoints |
| `server/app/database.py` | Database setup |
| `server/app/main.py` | Updated with auth |
| `server/requirements.txt` | Updated dependencies |

## 🔑 API Endpoints

### Public (No Auth Required)
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/verify-token
GET  /health
```

### Protected (Requires JWT Token)
```
GET  /api/files/*
POST /api/files/*
GET  /api/dashboard/*
POST /api/dashboard/*
```

## 💾 Database

**Type:** SQLite
**Location:** `server/insightmate.db`
**Table:** `users`

```sql
CREATE TABLE users (
  email VARCHAR PRIMARY KEY,
  full_name VARCHAR NOT NULL,
  hashed_password VARCHAR NOT NULL,
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  created_at DATETIME,
  updated_at DATETIME
)
```

## 🔐 Token Format

```
Header: Authorization
Value: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

JWT Contents (decoded):
{
  "sub": "user@example.com",    // subject (email)
  "exp": 1735689600              // expiration (30 days)
}
```

## 📊 User Flow

```
1. Landing Page (Public)
   ↓
2. Sign Up OR Sign In (Public)
   ↓
3. Backend validates credentials
   ↓
4. Generate JWT token
   ↓
5. Store token in localStorage
   ↓
6. Redirect to /data-cleaning-interface
   ↓
7. ProtectedRoute checks token exists
   ↓
8. Show page ✓
```

## 🛡️ Security Checklist

- [x] Passwords hashed with bcrypt
- [x] JWT tokens with 30-day expiration
- [x] Protected routes with token check
- [x] Email validation on signup
- [x] Password strength indicator
- [x] HTTPS ready (add in production)
- [ ] Rate limiting (todo)
- [ ] Email verification (todo)

## 🧪 Testing Commands

### Test Registration
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### Test Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### Test Protected Endpoint
```bash
curl -X GET http://localhost:8000/api/files \
  -H "Authorization: Bearer <your_token>"
```

## 🎨 Design Colors

```css
/* Primary Colors */
--cyan: #06b6d4;
--blue: #2563eb;
--purple: #a855f7;

/* Backgrounds */
--black: #000000;
--dark: #1e293b;
--slate: #334155;

/* Text */
--white: #ffffff;
--light: #f1f5f9;

/* Status */
--success: #10b981;
--error: #ef4444;
--warning: #f59e0b;
```

## 📱 Responsive Breakpoints

```css
Mobile:    < 640px
Tablet:    640px - 1024px
Desktop:   > 1024px
```

## ⚙️ Environment Variables

Create `server/.env`:
```
JWT_SECRET_KEY=your-secret-key-here
DATABASE_URL=sqlite:///./insightmate.db
PORT=8000
```

## 🔄 Token Lifecycle

```
1. User Register/Login
   ↓
2. Backend creates JWT: 
   sign({sub: email}, SECRET_KEY)
   ↓
3. Frontend stores token:
   localStorage.setItem('token', token)
   ↓
4. Every API request:
   Add: Authorization: Bearer token
   ↓
5. Backend verifies:
   decode(token, SECRET_KEY)
   ↓
6. If valid: Process request
7. If invalid/expired: Return 401
   ↓
8. After 30 days:
   Token expires → User must login again
```

## 🐛 Common Issues & Fixes

### "Database file not found"
**Solution:** Backend creates it automatically on first run

### "Email already registered"
**Solution:** Use different email or login with existing account

### "Invalid email or password"
**Solution:** Check email spelling and password case-sensitivity

### "401 Unauthorized"
**Solution:** Token expired or invalid. Login again.

### "CORS error"
**Solution:** Backend has CORS enabled. Check if both servers running.

### "Token not sending"
**Solution:** Check localStorage has 'token' key. Use DevTools → Application tab

## 📚 Documentation Files

- **AUTH_SYSTEM.md** - Complete authentication guide
- **IMPLEMENTATION_SUMMARY.md** - What was built
- **VISUAL_GUIDE.md** - Architecture diagrams
- **QUICK_REFERENCE.md** - This file

## 🎯 Next Steps

### Short Term (Easy)
- [ ] Test registration/login flow
- [ ] Verify database created
- [ ] Check token stored in localStorage
- [ ] Test protected routes redirect

### Medium Term (More Features)
- [ ] Add password reset
- [ ] Add email verification
- [ ] Add profile management
- [ ] Add logout button

### Long Term (Production)
- [ ] Switch to PostgreSQL
- [ ] Add rate limiting
- [ ] Enable HTTPS
- [ ] Setup CI/CD pipeline
- [ ] Add monitoring & logging

## 💡 Key Code Snippets

### Get Current Token
```javascript
const token = localStorage.getItem('token');
```

### Get Current User
```javascript
const user = JSON.parse(localStorage.getItem('user'));
console.log(user.email);
```

### Make Authenticated Request
```javascript
import api from '../../utils/axios';

const response = await api.post('/api/files/upload', formData);
// Token automatically added by interceptor
```

### Check if User Logged In
```javascript
const isAuthenticated = !!localStorage.getItem('token');
```

### Logout (Not Yet Implemented)
```javascript
localStorage.removeItem('token');
localStorage.removeItem('user');
navigate('/signin');
```

## 🚨 IMPORTANT REMINDERS

1. **First Time Setup:**
   ```bash
   pip install -r requirements.txt
   npm install
   ```

2. **Both Servers Must Run:**
   - Backend: http://localhost:8000
   - Frontend: http://localhost:5173

3. **Database Auto-Creates:**
   - `insightmate.db` in server root
   - `users` table auto-created on startup

4. **Token Lasts 30 Days:**
   - After that, user must login again
   - Delete `insightmate.db` to reset all users

5. **Password Min 8 Characters:**
   - Must mix upper, lower, numbers
   - Special characters boost strength

## 📞 Support

- **Backend not starting?** Check Python version ≥ 3.8
- **Frontend not starting?** Check Node ≥ 14
- **Database error?** Delete `insightmate.db` and restart
- **Port already in use?** Change PORT in `.env` or config

---

**Everything is ready to use!** Just run both servers and visit http://localhost:5173 🎉
