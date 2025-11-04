# InsightMate AI - Authentication & Authorization Guide

## 🔐 Overview

The application now includes a complete authentication system with:
- User registration with email and password
- JWT-based token authentication
- Protected routes (only authenticated users can access data cleaning, analytics, etc.)
- Automatic redirects to login for unauthenticated users
- Session persistence with localStorage

## 📋 System Architecture

### Frontend (React)
```
Landing Page (Public)
    ↓
    ├─→ Sign Up Page (Public)
    │   └─→ Create account
    │       ↓
    │   Submit to backend
    │       ↓
    │   Get JWT token + redirect
    │       ↓
    │   Data Cleaning Interface (Protected)
    │
    └─→ Sign In Page (Public)
        └─→ Login with credentials
            ↓
        Submit to backend
            ↓
        Get JWT token + redirect
            ↓
        Data Cleaning Interface (Protected)
```

### Backend (FastAPI)
```
SQLite Database (insightmate.db)
    ↓
User Model (email, password_hash, full_name, etc.)
    ↓
Auth Endpoints:
    - POST /api/auth/register
    - POST /api/auth/login
    - POST /api/auth/verify-token
    ↓
Protected Endpoints:
    - All /api/files/* endpoints
    - All /api/dashboard/* endpoints
    - All /api/chat/* endpoints
```

## 🚀 Getting Started

### 1. Backend Setup

#### Install Dependencies
```bash
cd server
pip install -r requirements.txt
```

#### New packages added:
- `sqlalchemy>=2.0.0` - ORM for database
- `passlib[bcrypt]>=1.7.4` - Password hashing
- `python-jose[cryptography]>=3.3.0` - JWT token creation/verification
- `pydantic[email]` - Email validation

#### Start Backend
```bash
cd server
python app/main.py
```

The backend will automatically:
- Create SQLite database (`insightmate.db`)
- Create `users` table
- Initialize all required tables
- Start on `http://localhost:8000`

#### Verify Backend Health
```bash
curl http://localhost:8000/health
# Response: {"status": "ok", "version": "1.0.0"}
```

### 2. Frontend Setup

Routes are already configured in `client/src/Routes.jsx`:
- `/` → Landing page
- `/signup` → Registration page
- `/signin` → Login page
- `/data-cleaning-interface` → Protected (requires auth)
- Other feature pages → Protected (require auth)

#### Start Frontend
```bash
cd client
npm install  # if needed
npm run dev
```

Frontend will run on `http://localhost:5173`

## 📚 API Endpoints

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "full_name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response:
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "email": "john@example.com",
    "full_name": "John Doe",
    "is_active": true,
    "is_verified": false,
    "created_at": "2025-01-15T10:30:00"
  }
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response: Same as register
```

#### Verify Token
```http
POST /api/auth/verify-token
Content-Type: application/json

{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Response:
{
  "valid": true,
  "email": "john@example.com"
}
```

## 🔑 How Authentication Works

### Frontend Flow

#### 1. Sign Up
```javascript
// User fills form and submits
const response = await api.post('/api/auth/register', {
  full_name: 'John Doe',
  email: 'john@example.com',
  password: 'SecurePass123!'
});

// Store token in localStorage
localStorage.setItem('token', response.data.access_token);
localStorage.setItem('user', JSON.stringify(response.data.user));

// Redirect to app
navigate('/data-cleaning-interface');
```

#### 2. Protected Route Check
```javascript
// In Routes.jsx
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/signin" replace />;
};
```

#### 3. API Requests with Token
```javascript
// axios.js interceptor automatically adds token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### Backend Flow

#### 1. User Registration
```python
# AuthService.register_user()
- Hash password with bcrypt
- Check if email already exists
- Create new User in SQLite
- Return user object
```

#### 2. JWT Token Creation
```python
# create_access_token()
- Create JWT payload: {"sub": user.email, "exp": expiration}
- Sign with SECRET_KEY
- Return encoded token
```

#### 3. Protected Endpoints
```python
# All endpoints can use:
@router.get("/some-endpoint")
async def protected_endpoint(
    db: Session = Depends(get_db),
    credentials: HTTPAuthCredentials = Depends(security)
):
    email = verify_token(credentials)  # Extracts email from JWT
    user = db.query(User).filter(User.email == email).first()
    # User is now authenticated!
```

## 🔒 Security Features

### Password Security
- ✅ Hashed with bcrypt (not stored as plain text)
- ✅ Minimum 8 characters required
- ✅ Password strength indicator on signup

### Token Security
- ✅ JWT tokens expire after 30 days
- ✅ Tokens stored in localStorage (consider httpOnly cookie in production)
- ✅ Bearer authentication on all protected endpoints
- ✅ Token verification on every request

### Database Security
- ✅ SQLite with local file (can upgrade to PostgreSQL)
- ✅ User emails are unique
- ✅ Account status tracked (is_active, is_verified)

## 🛠️ Environment Variables

Create `.env` file in server directory:

```bash
# JWT Configuration
JWT_SECRET_KEY=your-super-secret-key-change-this-in-production

# Database (optional, defaults to SQLite)
DATABASE_URL=sqlite:///./insightmate.db

# Or for PostgreSQL:
# DATABASE_URL=postgresql://user:password@localhost/insightmate

# API Port
PORT=8000
```

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
  email VARCHAR PRIMARY KEY,
  full_name VARCHAR NOT NULL,
  hashed_password VARCHAR NOT NULL,
  is_active BOOLEAN DEFAULT true,
  is_verified BOOLEAN DEFAULT false,
  created_at DATETIME DEFAULT now(),
  updated_at DATETIME DEFAULT now()
)
```

## ✅ Testing the Auth System

### 1. Test Registration
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Test User",
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### 2. Test Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "TestPass123!"
  }'
```

### 3. Test Protected Endpoint
```bash
curl -X GET http://localhost:8000/api/files \
  -H "Authorization: Bearer <your_token_here>"
```

### 4. Test with Invalid Token
```bash
curl -X GET http://localhost:8000/api/files \
  -H "Authorization: Bearer invalid_token"
# Should return 401 Unauthorized
```

## 🎯 Complete User Flow

```
1. User visits http://localhost:5173/
   ↓
2. Sees Landing page (no login required)
   ├─→ Can view features
   ├─→ Can read "How It Works"
   ├─→ Can view contact section
   └─→ Click "Get Started" or "Sign In"
   ↓
3a. NEW USER - Click "Get Started"
   ↓
   - Redirected to /signup
   - Fill form (name, email, password)
   - Password strength indicator shows
   - Click "Create Account"
   ↓
   - Backend validates & hashes password
   - Creates user in SQLite
   - Returns JWT token
   - Frontend stores token in localStorage
   - Redirects to /data-cleaning-interface
   ↓
3b. EXISTING USER - Click "Sign In"
   ↓
   - Redirected to /signin
   - Fill email & password
   - Optional "Remember Me" checkbox
   - Click "Sign In"
   ↓
   - Backend validates credentials
   - Returns JWT token
   - Frontend stores token
   - Redirects to /data-cleaning-interface
   ↓
4. USER LOGGED IN
   ↓
   - Can upload files
   - Can clean data
   - Can view analytics
   - Can build models
   - Etc.
   ↓
5. LOGOUT (implement this later)
   ↓
   - Clear localStorage
   - Redirect to home
   ↓
6. NEXT LOGIN
   ↓
   - If token still valid (< 30 days):
     - Auto-login on next visit
   - If token expired:
     - Redirect to /signin
```

## 🚨 Error Handling

### Registration Errors
```javascript
// Email already exists
{status: 400, detail: "Email already registered"}

// Password too short
{status: 400, detail: "Password must be at least 8 characters"}

// Invalid email format
{status: 422, detail: "Invalid email address"}
```

### Login Errors
```javascript
// Invalid credentials
{status: 401, detail: "Invalid email or password"}

// Account disabled
{status: 403, detail: "User account is disabled"}

// Token expired
{status: 401, detail: "Token expired or invalid"}
```

## 📱 Frontend Integration Checklist

- [x] Landing page created
- [x] Sign Up page created  
- [x] Sign In page created
- [x] Routes protected with ProtectedRoute
- [x] JWT token stored in localStorage
- [x] Redirect logic on auth success
- [ ] Auto-logout on token expiration
- [ ] Password reset functionality
- [ ] Email verification
- [ ] Refresh token rotation

## 🔄 Backend Integration Checklist

- [x] User model with password hashing
- [x] JWT token creation & verification
- [x] Auth endpoints (register, login)
- [x] Database initialization
- [x] SQLAlchemy ORM setup
- [ ] Email verification endpoint
- [ ] Password reset endpoint
- [ ] Account deactivation
- [ ] Admin user management

## 📈 Next Steps

1. **Password Reset**
   - Forgot password link on login
   - Email-based reset token
   - Update password endpoint

2. **Email Verification**
   - Send verification email on signup
   - Verify email before allowing login
   - Resend verification option

3. **OAuth Social Login**
   - Google login integration
   - GitHub login integration
   - Facebook login (started in SignIn page)

4. **Two-Factor Authentication**
   - SMS or authenticator app
   - Backup codes
   - Security settings page

5. **Account Management**
   - Profile edit page
   - Change password
   - Delete account
   - Activity log

## 💡 Tips for Production

1. **Use environment variables** for JWT_SECRET_KEY
2. **Switch to PostgreSQL** for production database
3. **Use httpOnly cookies** instead of localStorage for tokens
4. **Enable HTTPS** in production
5. **Add rate limiting** to auth endpoints
6. **Implement CSRF protection**
7. **Add logging** for security events
8. **Regular security audits**

---

**Questions?** Check the API documentation at `http://localhost:8000/docs` when the server is running.
