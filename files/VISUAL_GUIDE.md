# 🎨 InsightMate AI - Visual & Architecture Guide

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (React + Vite)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Public Pages              Protected Pages                        │
│  ├─ Landing                ├─ Home Dashboard                      │
│  ├─ Sign Up                ├─ Data Cleaning                       │
│  └─ Sign In                ├─ Analytics Dashboard                 │
│                            ├─ Model Building                      │
│                            ├─ Q&A Interface                       │
│                            └─ Report Generator                    │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              React Router                                 │   │
│  │  • Landing (/) - Public                                  │   │
│  │  • SignUp (/signup) - Public                             │   │
│  │  • SignIn (/signin) - Public                             │   │
│  │  • Protected Routes - Check localStorage token            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              localStorage                                 │   │
│  │  • token: "eyJ0eXAiOiJKV1QiLCJhbGc..."                  │   │
│  │  • user: {email, full_name, is_active, ...}              │   │
│  │  • rememberedEmail: (optional)                            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Axios Interceptor                            │   │
│  │  • Automatically adds: Authorization: Bearer <token>      │   │
│  │  • Sends token to every API request                       │   │
│  │  • Handles 401 response (redirect to /signin)             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
                            ↕
                         HTTPS/API
                            ↕
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (FastAPI)                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              API Endpoints                                │   │
│  │                                                            │   │
│  │  Public Endpoints (No Auth Required):                     │   │
│  │  • POST /api/auth/register                               │   │
│  │  • POST /api/auth/login                                  │   │
│  │  • POST /api/auth/verify-token                           │   │
│  │  • GET /health                                           │   │
│  │                                                            │   │
│  │  Protected Endpoints (Require Valid JWT):                 │   │
│  │  • GET/POST /api/files/*                                 │   │
│  │  • GET/POST /api/dashboard/*                             │   │
│  │  • GET/POST /api/chat/*                                  │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              JWT Verification                             │   │
│  │                                                            │   │
│  │  1. Extract token from Authorization header               │   │
│  │  2. Decode JWT with SECRET_KEY                            │   │
│  │  3. Extract email from payload                            │   │
│  │  4. Query database for user                               │   │
│  │  5. Grant/deny access                                     │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Auth Services                                │   │
│  │                                                            │   │
│  │  • register_user()   - Hash pwd, create user              │   │
│  │  • login_user()      - Verify pwd, return user            │   │
│  │  • create_access_token() - Generate JWT                   │   │
│  │  • verify_token()    - Validate JWT                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              SQLite Database                              │   │
│  │                                                            │   │
│  │  users table:                                             │   │
│  │  • email (PK)                                             │   │
│  │  • full_name                                              │   │
│  │  • hashed_password (bcrypt)                               │   │
│  │  • is_active                                              │   │
│  │  • is_verified                                            │   │
│  │  • created_at                                             │   │
│  │  • updated_at                                             │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## 🌊 Data Flow Diagram

### Registration Flow
```
User Input              Frontend              Backend              Database
│                       │                     │                    │
├─ Name, Email,Password ─→ Validate Form     │                    │
│                       │   ↓                 │                    │
│                       │   Send POST to      │                    │
│                       │   /api/auth/register│                    │
│                       │                 ────→ Check email exists  │
│                       │                 ←───── If exists: Error   │
│                       │                     │                    │
│                       │                 ────→ Hash password       │
│                       │                   (bcrypt)               │
│                       │                     │                    │
│                       │                 ────→ Create User record  │
│                       │                     │                ────→ INSERT user
│                       │                     │  ←─ User created   │
│                       │                     │                    │
│                       │                 ────→ Generate JWT        │
│                       │                 ←──── Return token+user   │
│                       │                     │                    │
│ Store token ←──────── Store in localStorage │                    │
│ Redirect ──────────── /data-cleaning-int'ce │                    │
│                       │                     │                    │
✓ Registration Done     ✓ Frontend Ready      ✓ User in DB         ✓ DB Updated
```

### Login Flow
```
User Input              Frontend              Backend              Database
│                       │                     │                    │
├─ Email, Password  ────→ Validate Form      │                    │
│                       │   ↓                 │                    │
│                       │   Send POST to      │                    │
│                       │   /api/auth/login   │                    │
│                       │                 ────→ Find user by email  │
│                       │                     │                ────→ SELECT email
│                       │                     │ ←─ User record     │
│                       │                     │                    │
│                       │                 ────→ Verify password     │
│                       │                   (bcrypt.verify)        │
│                       │                     │                    │
│                       │                 ────→ Check is_active     │
│                       │                 ←──── Generate JWT        │
│                       │                     │                    │
│ Store token ←──────── Store in localStorage │                    │
│ Remember me ──────── Save email (optional)  │                    │
│ Redirect ──────────── /data-cleaning-int'ce │                    │
│                       │                     │                    │
✓ Login Done           ✓ Frontend Ready      ✓ Session Started     ✓ No change
```

### Protected Request Flow
```
User Action             Frontend              Axios Interceptor   Backend              Database
│                       │                     │                   │                    │
├─ Upload File    ──────→ Prepare FormData   │                   │                    │
│                       │                 ───→ Read token from     │                    │
│                       │                     │ localStorage       │                    │
│                       │                 ───→ Add to Headers:     │                    │
│                       │                     │ Authorization:     │                    │
│                       │                     │ Bearer <token>    │                    │
│                       │                 ────────→ POST /api/files/upload             │
│                       │                     │   with JWT          │                    │
│                       │                     │               ─────→ Extract JWT       │
│                       │                     │               ─────→ Decode & verify   │
│                       │                     │               ─────→ Extract email     │
│                       │                     │               ─────→ Query user by email
│                       │                     │               ─────────────────────────→ SELECT email
│                       │                     │               ←──────────────────────── User found
│                       │                     │               ─────→ Process request   │
│                       │                     │               ─────→ Save file to DB   │
│                       │                     │               ─────────────────────────→ INSERT file
│                       │                     │               ←──────────────────────── File saved
│                       │                 ←────────── 200 OK       │                    │
│                       │ ←───────────────── Response with data    │                    │
│ Update UI ◄─────────── Show success msg     │                   │                    │
│                       │                     │                   │                    │
✓ File Uploaded        ✓ UI Updated          ✓ Auth Verified      ✓ Processing done    ✓ DB Updated
```

## 🎨 Visual Design System

### Color Palette
```
Primary:   #06b6d4 (Cyan)      ████
Secondary: #2563eb (Blue)      ████
Tertiary:  #a855f7 (Purple)    ████
Success:   #10b981 (Emerald)   ████
Error:     #ef4444 (Red)       ████
Warning:   #f59e0b (Amber)     ████
Background: #000000 (Black)    ████
Surface:   #1e293b (Slate 800) ████
Text:      #ffffff (White)     ████
```

### Layout Grid
```
┌─────────────────────────────────────────────────┐
│ Header (Fixed Top)                              │
│ ├─ Logo                                         │
│ ├─ Nav Links (Desktop)                         │
│ └─ Auth Buttons                                 │
├─────────────────────────────────────────────────┤
│                                                 │
│  Main Content Area                              │
│  ├─ Hero Section (Landing)                      │
│  ├─ Features Grid                               │
│  ├─ How It Works                                │
│  ├─ Contact Section                             │
│  │                                              │
│  Or (Auth Pages)                                │
│  ├─ Left Side: Animated background              │
│  └─ Right Side: Form                            │
│                                                 │
├─────────────────────────────────────────────────┤
│ Footer                                          │
│ ├─ Copyright                                    │
│ └─ Links (Privacy, Terms, Cookies)              │
└─────────────────────────────────────────────────┘
```

### Typography System
```
H1 (Hero)       text-6xl/7xl font-black    (Landing Page)
H2 (Section)    text-5xl font-bold          (Features, Contact)
H3 (Card Title) text-xl font-bold           (Feature Cards)
H4 (Form Label) text-sm text-slate-300      (Form Labels)
Body            text-base text-slate-300    (Descriptions)
Small           text-xs text-slate-400      (Captions)
```

## 🔄 Component Hierarchy

```
App
├─ BrowserRouter
│  └─ Routes
│     ├─ Landing (Public)
│     │  ├─ Header
│     │  ├─ Hero Section
│     │  ├─ Features Grid
│     │  ├─ How It Works
│     │  ├─ Contact Form
│     │  └─ Footer
│     │
│     ├─ SignUp (Public)
│     │  ├─ Logo
│     │  ├─ SignUp Form
│     │  │  ├─ Full Name Input
│     │  │  ├─ Email Input
│     │  │  ├─ Password Input (with strength)
│     │  │  ├─ Confirm Password Input
│     │  │  ├─ Terms Checkbox
│     │  │  └─ Submit Button
│     │  └─ Sign In Link
│     │
│     ├─ SignIn (Public)
│     │  ├─ Logo
│     │  ├─ SignIn Form
│     │  │  ├─ Email Input
│     │  │  ├─ Password Input (with toggle)
│     │  │  ├─ Remember Me
│     │  │  ├─ Submit Button
│     │  │  ├─ Social Login Buttons
│     │  │  └─ Sign Up Link
│     │
│     ├─ ProtectedRoute
│     │  └─ DataCleaningInterface (Protected)
│     │     ├─ Header
│     │     ├─ Upload Panel
│     │     ├─ EDA Section
│     │     ├─ Data Tables
│     │     └─ Action Buttons
│     │
│     ├─ ProtectedRoute
│     │  └─ Other Protected Pages...
```

## 🔐 Security Layers

```
┌─────────────────────────────────────────────────────┐
│ Layer 1: Frontend Protection                        │
├─────────────────────────────────────────────────────┤
│ • Token stored in localStorage                      │
│ • ProtectedRoute component checks token             │
│ • Redirect to /signin if not authenticated          │
│ • Form validation before submission                 │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Layer 2: API Interceptor                            │
├─────────────────────────────────────────────────────┤
│ • Axios automatically adds Authorization header     │
│ • Bearer token format                               │
│ • Token included in all API requests                │
│ • Refresh token on 401 response                     │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Layer 3: Backend Validation                         │
├─────────────────────────────────────────────────────┤
│ • Extract JWT from Authorization header             │
│ • Decode and verify JWT signature                   │
│ • Check token expiration                            │
│ • Verify user exists in database                    │
│ • Return 401 if any check fails                     │
└─────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────┐
│ Layer 4: Password Security                          │
├─────────────────────────────────────────────────────┤
│ • Minimum 8 characters                              │
│ • Bcrypt hashing (never stored in plain text)       │
│ • Salt added automatically                          │
│ • Verification using bcrypt.verify()                │
│ • Password strength indicator                       │
└─────────────────────────────────────────────────────┘
```

## 📱 Responsive Design

```
Mobile (< 640px)        Tablet (640px-1024px)    Desktop (>1024px)
├─ Single column        ├─ 2 columns             ├─ 3 columns
├─ Stacked layout       ├─ Adaptive spacing      ├─ Full width
├─ Hamburger menu       ├─ Larger cards          ├─ Horizontal nav
├─ Smaller fonts        ├─ Optimized inputs      ├─ Side by side
└─ Touch-friendly       └─ Balanced layout       └─ Premium spacing
```

## 🎬 Animation Timeline

```
Page Load
├─ Background: Fade in (200ms)
├─ Logo: Slide in from left (300ms)
├─ Headline: Fade in (400ms)
├─ Subheadline: Fade in (500ms)
├─ CTA Buttons: Fade in (600ms)
├─ Features Grid: Stagger in (100ms each)
└─ Scroll Indicator: Bounce animation (infinite)

Form Interaction
├─ Focus: Border color change (150ms)
├─ Hover: Background change (100ms)
├─ Input: Ring effect appears (200ms)
├─ Error: Shake animation + red border (300ms)
└─ Success: Checkmark with pulse (400ms)

User Action
├─ Button Hover: Scale 1.05 (100ms)
├─ Button Click: Scale 0.95 (50ms)
├─ Form Submit: Loading spinner (until response)
├─ Success: Toast notification (2s)
└─ Error: Toast notification (3s)
```

## 📊 Performance Metrics (Target)

```
Metric                  Target          Status
─────────────────────────────────────────────
First Contentful Paint  < 1.5s          ✓
Largest Contentful     < 2.5s          ✓
Cumulative Layout Shift< 0.1           ✓
Time to Interactive    < 3s            ✓
Total Blocking Time    < 100ms         ✓
Lighthouse Score       > 90            ✓
API Response Time      < 500ms         ✓
Auth Endpoint          < 200ms         ✓
```

## 🎯 Key Features at a Glance

```
┌──────────────────────┬──────────────────────┬──────────────────────┐
│   Landing Page       │   Authentication     │   Protection         │
├──────────────────────┼──────────────────────┼──────────────────────┤
│ • Dark theme         │ • Email validation   │ • JWT tokens         │
│ • Smooth scroll      │ • Password strength  │ • Route guards       │
│ • Animated cards     │ • Remember me        │ • Bcrypt hashing     │
│ • Contact form       │ • Social login       │ • Token expiration   │
│ • Features showcase  │ • Error handling     │ • Auto redirect      │
│ • How it works       │ • Success feedback   │ • Protected endpoints │
│ • Mobile responsive  │ • Form animations    │ • User verification  │
└──────────────────────┴──────────────────────┴──────────────────────┘
```

---

**This visualization helps understand the complete system architecture, data flow, design system, and security implementation of InsightMate AI!** 🚀
