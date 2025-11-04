# ⚡ InsightMate Landing Page - Quick Start

## 🚀 Get Started in 2 Minutes

### Step 1: Start Backend
```bash
cd server
python -m uvicorn app.main:app --reload
# Backend runs on http://localhost:8000
```

### Step 2: Start Frontend
```bash
cd client
npm run dev
# Frontend runs on http://localhost:5173
```

### Step 3: Open in Browser
Visit: **http://localhost:5173/**

---

## 📋 Testing Checklist

### Landing Page Elements
- [ ] Header displays "InsightMate AI" with logo
- [ ] Navigation menu shows: Features, How It Works, Contact
- [ ] Hero section shows large brain logo
- [ ] Hero title: "InsightMate AI" (gradient text)
- [ ] Hero subtitle: "Your Intelligent Data Analytics Partner"
- [ ] 4 feature badges visible: AI-Powered, Lightning Fast, No Coding, Real-time
- [ ] "Start Free Trial" button is cyan-blue gradient
- [ ] "Sign In" button has cyan border
- [ ] Scroll indicator arrow is animated

### Feature Sections
- [ ] Features grid shows 6 cards
- [ ] Each card has icon + title + description
- [ ] Cards lift up on hover
- [ ] How It Works shows 4 steps (01, 02, 03, 04)
- [ ] Steps have colored icons
- [ ] "Get Started Now" button visible
- [ ] Contact form visible with 3 contact cards
- [ ] Footer has 4 columns of links

### Animation Tests
- [ ] Logo scales and rotates on hover
- [ ] Feature cards animate in sequence
- [ ] Buttons have hover effects
- [ ] Form inputs scale on focus
- [ ] Scroll indicator bounces continuously
- [ ] Floating cards in hero section move

### Navigation Tests
- [ ] Click "Register" → Goes to `/signup`
- [ ] Click "Sign In" → Goes to `/signin`
- [ ] Click "Features" link → Scrolls to features
- [ ] Click "How It Works" link → Scrolls to how-it-works
- [ ] Click "Contact" link → Scrolls to contact
- [ ] Logo click → Stays on landing page

### Button Tests
- [ ] "Start Free Trial" → Routes to signup
- [ ] "Sign In" (header) → Routes to signin
- [ ] "Get Started Now" → Routes to signup
- [ ] Contact form submit → Shows success message
- [ ] All buttons have hover animations

### Responsive Tests
- [ ] Mobile view (375px): Mobile menu appears
- [ ] Tablet view (768px): Navigation visible
- [ ] Desktop view (1024px): Full layout
- [ ] Text sizes scale appropriately
- [ ] All buttons clickable on mobile
- [ ] No horizontal scrolling

### Form Tests
- [ ] Can type in Name input
- [ ] Can type in Email input
- [ ] Can type in Message textarea
- [ ] Submit button is clickable
- [ ] Form data is preserved while typing

---

## 🎨 Visual Checklist

### Colors
- [ ] Dark black background throughout
- [ ] Cyan gradient on text/buttons
- [ ] Purple/blue accents visible
- [ ] No jarring color transitions
- [ ] Contrast is readable

### Typography
- [ ] Headline is large and prominent
- [ ] Body text is readable
- [ ] No text overflow on mobile
- [ ] Font sizes are consistent

### Layout
- [ ] Sections are well spaced
- [ ] No content bleeding edges
- [ ] Cards are aligned properly
- [ ] Footer is at bottom
- [ ] Max-width container at 6xl

---

## 🐛 Common Issues & Fixes

### Issue: Buttons not navigating
**Solution**: 
- Check backend is running
- Ensure Routes.jsx has correct paths
- Clear browser cache (Ctrl+Shift+Delete)
- Check console for errors (F12)

### Issue: Animations stutter
**Solution**:
- Close browser tabs/extensions
- Check GPU acceleration enabled
- Update browser to latest version
- Check system resources

### Issue: Logo not showing
**Solution**:
- Ensure `Brain` icon exists in AppIcon.jsx
- Check Icon component imports correctly
- Verify tailwind classes are loaded

### Issue: Form won't submit
**Solution**:
- Check console for JavaScript errors
- Verify form has proper `onSubmit` handler
- Ensure input names are correct
- Check network in DevTools

### Issue: Animations don't play
**Solution**:
- Verify framer-motion is installed
- Check npm packages installed correctly
- Try hard refresh (Ctrl+Shift+R)
- Check browser supports CSS transforms

---

## 📊 Feature Overview

| Section | Status | Features |
|---------|--------|----------|
| Header | ✅ Done | Logo, nav, auth buttons |
| Hero | ✅ Done | Headline, badges, CTAs |
| Features | ✅ Done | 6 cards with animations |
| How It Works | ✅ Done | 4-step process |
| Contact | ✅ Done | Form + contact cards |
| Footer | ✅ Done | 4-column layout |

---

## 🔗 Quick Links

| Page | URL | Purpose |
|------|-----|---------|
| Landing | http://localhost:5173/ | Home page |
| Sign Up | http://localhost:5173/signup | Register |
| Sign In | http://localhost:5173/signin | Login |
| Backend | http://localhost:8000 | API server |
| API Docs | http://localhost:8000/docs | Swagger UI |

---

## 💡 Tips & Tricks

### Debugging
```bash
# Check browser console (F12)
# Look for errors in Network tab
# Use DevTools to inspect elements
# Check mobile responsive mode (Ctrl+Shift+M)
```

### Testing Signup Flow
1. Click "Register" button
2. Fill: Name, Email, Password
3. Confirm password matches
4. Click "Create Account"
5. Should redirect to `/data-cleaning-interface`

### Testing Signin Flow
1. Click "Sign In" button
2. Fill: Email (from signup), Password
3. Click "Sign In"
4. Should redirect to `/data-cleaning-interface`

### Checking Network Requests
1. Open DevTools (F12)
2. Go to Network tab
3. Register or Sign In
4. See POST requests to `/api/auth/`
5. Check response includes token

---

## 🎯 Success Criteria

✅ Landing page loads without errors  
✅ All navigation links work  
✅ Animations play smoothly  
✅ Buttons navigate to correct pages  
✅ Contact form is interactive  
✅ Page is responsive on all sizes  
✅ No console errors  
✅ 60 FPS animations  

---

## 📞 Support

**Backend API**: `http://localhost:8000/api/auth/`

**API Endpoints:**
- `POST /api/auth/register` - Create account
- `POST /api/auth/login` - Sign in
- `POST /api/auth/verify-token` - Check token

**Frontend Routes:**
- `/` - Landing page
- `/signup` - Registration
- `/signin` - Login
- `/data-cleaning-interface` - Protected (requires auth)

---

## 🚀 Production Deployment

### Before deploying:
1. ✅ Test all user flows
2. ✅ Check responsive on mobile
3. ✅ Optimize images
4. ✅ Set environment variables
5. ✅ Update contact info
6. ✅ Setup SSL certificate
7. ✅ Enable analytics

### Deployment checklist:
- [ ] Update API URLs for production
- [ ] Change JWT_SECRET_KEY
- [ ] Enable HTTPS only
- [ ] Setup database backup
- [ ] Configure email service
- [ ] Setup monitoring
- [ ] Create deployment guide

---

**Last Updated**: October 29, 2025  
**Version**: 2.0  
**Status**: ✅ Ready to Test
