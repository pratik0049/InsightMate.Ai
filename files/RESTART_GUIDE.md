# Quick Restart Guide

## 1️⃣ Clear Empty Chat Files (Optional but Recommended)
Open PowerShell and run:
```powershell
Remove-Item "C:\Users\admin\Desktop\InsightMate-AI-main\server\chat_store\*.json" -Force
```

## 2️⃣ Start Backend Server
Open PowerShell in the InsightMate-AI-main folder:
```powershell
cd C:\Users\admin\Desktop\InsightMate-AI-main
python -m uvicorn server.app.main:app --host 0.0.0.0 --port 8000 --reload
```

Wait for: `Uvicorn running on http://0.0.0.0:8000`

## 3️⃣ Start Frontend Server (New PowerShell Window)
```powershell
cd C:\Users\admin\Desktop\InsightMate-AI-main\client
npm run dev
```

Wait for: `VITE v... ready in ... ms`

## 4️⃣ Open Browser
Go to: http://localhost:5173

## ✅ What You Should See
- Chat history loads (empty if you cleared files, or showing previous chats)
- Upload file → chat created
- Click previous chat → loads without 404
- Send message → AI responds
- Chat history persists

## 🐛 If Something's Wrong
Check the browser console (F12) for errors:
- **404 errors**: Check if API paths changed back to `${BASE_URL}`
- **Connection refused**: Make sure backend is running on port 8000
- **Empty chats**: Check if chats are being persisted (look in `server/chat_store/`)

## 📝 Files Changed
- `server/app/services/chat_service.py` - Chat persistence fix
- `client/src/pages/ai-q-a-interface/index.jsx` - API endpoint fix
