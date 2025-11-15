# ⚡ Quick Start Guide

## 🎯 Fastest Way to Get Running

### 1. Prerequisites Check
- ✅ Docker Desktop installed and running
- ✅ Node.js 18+ installed
- ✅ Gemini API key ([Get it here](https://makersuite.google.com/app/apikey))
- ✅ Email account with IMAP enabled (Gmail, Outlook, etc.)

### 2. One-Command Setup

```powershell
# Run setup script (Windows)
.\setup.ps1
```

**OR Manual Setup:**

```bash
# 1. Copy environment file
cp .env.example .env

# 2. Edit .env with your credentials
# REQUIRED: GEMINI_API_KEY, EMAIL_1_USER, EMAIL_1_PASSWORD

# 3. Start Docker services
docker-compose up -d

# 4. Wait 30 seconds for Elasticsearch
# Then install dependencies
npm install
```

### 3. Configure .env (IMPORTANT!)

Edit `.env` file:

```env
# GET THIS: https://makersuite.google.com/app/apikey
GEMINI_API_KEY=your_actual_api_key_here

# Your email (Gmail example - use App Password!)
EMAIL_1_USER=youremail@gmail.com
EMAIL_1_PASSWORD=your_app_password_here

# Second email (optional but recommended)
EMAIL_2_USER=another@outlook.com
EMAIL_2_PASSWORD=password_here
```

**Gmail Users:** Use [App Password](https://support.google.com/accounts/answer/185833), not regular password!

### 4. Start Backend

```bash
npm run dev
```

You should see:
```
✅ Created Elasticsearch index
✅ ChromaDB collection initialized
✅ Connected to IMAP account: youremail@gmail.com
📬 Found X emails to process
```

### 5. Start Frontend (New Terminal)

```bash
cd frontend
npm install
npm run dev
```

### 6. Open Browser

**Frontend:** http://localhost:5173
**Backend API:** http://localhost:3000

### 7. Test It!

1. **See your emails** - They should appear in the dashboard
2. **Search** - Try searching for keywords
3. **Filter** - Use the category filter to find "Interested" emails
4. **Click email** - Open detail view
5. **Generate AI Reply** - Click the button to see RAG in action

## 🐛 Quick Troubleshooting

### "Cannot connect to Elasticsearch"
```bash
# Check if running
docker ps

# Restart it
docker-compose restart elasticsearch

# Wait 30 seconds then try backend again
```

### "IMAP connection failed"
- Gmail: Enable 2FA and create App Password
- Outlook: Enable IMAP in settings
- Check credentials in `.env` are correct

### "Gemini API error"
- Verify API key is correct (no extra spaces)
- Check quota at https://makersuite.google.com/
- Ensure API is enabled

### "No emails showing"
- Check backend logs for "Found X emails"
- Ensure emails exist in last 30 days
- Try sending yourself a test email

## 📊 Quick Test

Send yourself this email to test categorization:

**Subject:** Interested in your product
**Body:** Hi, I'd like to learn more about your email solution. Can we schedule a demo?

It should:
1. Appear in dashboard immediately
2. Be categorized as "Interested"
3. Trigger Slack notification (if configured)

## 🎬 Next Steps

1. **Test API** - Import `postman_collection.json`
2. **Configure Notifications** - Add Slack webhook URL to `.env`
3. **Add Knowledge** - Use API to add custom knowledge base entries
4. **Create Demo Video** - See `DEMO_INSTRUCTIONS.txt`

## 📝 Key Commands

```bash
# Backend
npm run dev          # Development mode
npm run build        # Build TypeScript
npm start           # Production mode

# Frontend
cd frontend
npm run dev         # Development server
npm run build       # Build for production

# Docker
docker-compose up -d              # Start services
docker-compose down               # Stop services
docker-compose logs elasticsearch # View logs
```

## ✅ Success Checklist

- [ ] Backend running without errors
- [ ] Frontend showing emails
- [ ] Can search and filter emails
- [ ] AI categories showing correctly
- [ ] Can generate suggested replies
- [ ] Real-time sync working (send test email)

---

**Need help?** Check `README.md` for detailed documentation.

**Ready to demo?** See `DEMO_INSTRUCTIONS.txt` for video guide.
