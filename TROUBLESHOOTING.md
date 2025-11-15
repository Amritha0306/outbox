# 🔧 TROUBLESHOOTING GUIDE

## Common Issues & Solutions

### 🐳 Docker Issues

#### Elasticsearch won't start
**Symptoms:** Container keeps restarting, "Exiting with code 137"

**Solutions:**
```bash
# 1. Check if running
docker ps

# 2. Check logs
docker logs elasticsearch

# 3. Increase Docker memory
# Docker Desktop → Settings → Resources → Memory → 4GB+

# 4. Restart services
docker-compose down
docker-compose up -d

# 5. Verify it's running
curl http://localhost:9200
```

#### ChromaDB connection refused
**Symptoms:** "ECONNREFUSED localhost:8000"

**Solutions:**
```bash
# Check if running
docker ps | grep chroma

# Restart ChromaDB
docker-compose restart chromadb

# Check logs
docker logs chromadb
```

---

### 📧 Email/IMAP Issues

#### Gmail: Authentication failed
**Error:** "Invalid credentials" or "Username and password not accepted"

**Solutions:**
1. **Enable 2-Step Verification**
   - Go to: https://myaccount.google.com/security
   - Enable 2-Step Verification

2. **Generate App Password**
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Other device"
   - Copy the 16-character password
   - Use this in `.env` as `EMAIL_1_PASSWORD`

3. **Enable IMAP**
   - Gmail Settings → Forwarding and POP/IMAP
   - Enable IMAP

#### Outlook: Connection timeout
**Error:** "Timeout" or "Connection refused"

**Solutions:**
1. **Enable IMAP in Outlook**
   - Settings → View all Outlook settings
   - Mail → Sync email
   - Enable IMAP

2. **Use correct server**
   ```env
   EMAIL_1_HOST=outlook.office365.com
   # OR
   EMAIL_1_HOST=imap-mail.outlook.com
   ```

3. **Check firewall**
   - Ensure port 993 is not blocked

#### "No emails found in last 30 days"
**Symptoms:** Backend connects but shows no emails

**Solutions:**
1. **Check mailbox**
   - Ensure emails exist in INBOX
   - Check they're within 30 days

2. **Try different folder**
   - Some accounts use different folder names
   - Modify IMAP service to check other folders

3. **Send test email**
   - Send yourself an email
   - Should appear within seconds

---

### 🤖 Gemini API Issues

#### "API key not valid"
**Error:** "Invalid API key" or 401 Unauthorized

**Solutions:**
1. **Verify API key**
   ```bash
   # Check .env file
   cat .env | grep GEMINI_API_KEY
   ```

2. **Get new API key**
   - Visit: https://makersuite.google.com/app/apikey
   - Create new key
   - Update `.env`

3. **Check for extra spaces**
   ```env
   # WRONG
   GEMINI_API_KEY= your_key_here

   # CORRECT
   GEMINI_API_KEY=your_key_here
   ```

#### Rate limit exceeded
**Error:** "Resource exhausted" or 429 status

**Solutions:**
1. **Check quota**
   - Visit: https://makersuite.google.com/
   - View quota usage

2. **Add delay between requests**
   - Modify code to add delay if processing many emails

3. **Upgrade tier**
   - Consider paid tier for higher limits

#### Categorization not working
**Symptoms:** All emails marked "Uncategorized"

**Solutions:**
1. **Check API key is set**
2. **View backend logs for Gemini errors**
3. **Test with simple email**
4. **Verify internet connection**

---

### 🔍 Elasticsearch Issues

#### "No living connections"
**Error:** Cannot connect to Elasticsearch

**Solutions:**
```bash
# 1. Check if running
docker ps | grep elastic

# 2. Check health
curl http://localhost:9200/_cluster/health

# 3. Restart
docker-compose restart elasticsearch

# 4. Wait for it to be ready (30-60 seconds)

# 5. Check logs
docker logs elasticsearch -f
```

#### Index creation failed
**Error:** "resource_already_exists_exception"

**Solutions:**
```bash
# Delete existing index (CAUTION: deletes all emails)
curl -X DELETE http://localhost:9200/emails

# Restart backend to recreate
```

#### Search not returning results
**Symptoms:** Search works but no results

**Solutions:**
1. **Check if emails are indexed**
   ```bash
   curl http://localhost:9200/emails/_count
   ```

2. **View indexed emails**
   ```bash
   curl http://localhost:9200/emails/_search?size=1
   ```

3. **Reindex emails**
   - Stop backend
   - Delete index
   - Restart backend

---

### 💻 Backend Issues

#### "Cannot find module"
**Error:** Module not found errors

**Solutions:**
```bash
# Delete and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### TypeScript compilation errors
**Error:** Type errors when running

**Solutions:**
```bash
# Build TypeScript
npm run build

# Check for errors
npx tsc --noEmit
```

#### Port already in use
**Error:** "EADDRINUSE: address already in use :::3000"

**Solutions:**
```bash
# Windows: Kill process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Change port in .env
PORT=3001
```

#### Environment variables not loading
**Symptoms:** Undefined errors for config values

**Solutions:**
1. **Ensure .env exists**
   ```bash
   ls .env
   ```

2. **Check .env format**
   - No spaces around `=`
   - No quotes unless necessary
   - No comments on same line

3. **Restart backend after .env changes**

---

### 🌐 Frontend Issues

#### "Failed to fetch"
**Error:** Cannot connect to backend

**Solutions:**
1. **Check backend is running**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Check proxy configuration**
   - Verify `vite.config.ts` has proxy setup

3. **CORS error**
   - Backend should have CORS enabled
   - Check backend logs

#### Build errors
**Error:** TypeScript or build failures

**Solutions:**
```bash
cd frontend
rm -rf node_modules
npm install
npm run dev
```

#### Emails not displaying
**Symptoms:** Frontend loads but no emails

**Solutions:**
1. **Open browser console (F12)**
   - Check for JavaScript errors
   - Check network tab for API errors

2. **Test API directly**
   ```bash
   curl http://localhost:3000/api/emails/search
   ```

3. **Check backend has emails**
   - Backend logs should show indexed emails

---

### 🧠 ChromaDB / RAG Issues

#### "Connection refused" to ChromaDB
**Error:** Cannot connect to port 8000

**Solutions:**
```bash
# Check if running
docker ps | grep chroma

# Restart
docker-compose restart chromadb

# Check logs
docker logs chromadb
```

#### Suggested replies not working
**Symptoms:** Button doesn't generate reply

**Solutions:**
1. **Check ChromaDB is initialized**
   - Backend logs should show "ChromaDB collection initialized"

2. **Check Gemini API key**
   - RAG uses Gemini for embeddings and generation

3. **Test knowledge base**
   ```bash
   # Use Postman
   POST http://localhost:3000/api/knowledge/search
   Body: {"query": "test", "topK": 3}
   ```

---

## 🚨 Emergency Fixes

### Nuclear Option: Fresh Start
If nothing works, start fresh:

```bash
# 1. Stop everything
docker-compose down
npm stop
cd frontend && npm stop

# 2. Clean Docker
docker-compose down -v
docker system prune -f

# 3. Clean node_modules
rm -rf node_modules
cd frontend && rm -rf node_modules
cd ..

# 4. Restart setup
docker-compose up -d
npm install
cd frontend && npm install
cd ..

# 5. Wait 60 seconds for Elasticsearch

# 6. Start backend
npm run dev

# 7. Start frontend (new terminal)
cd frontend && npm run dev
```

### Check System Resources
```bash
# Windows
# Task Manager → Performance
# Ensure:
# - CPU < 80%
# - RAM available > 2GB
# - Disk not at 100%
```

---

## 📊 Debug Commands

### Check all services
```bash
# Docker
docker ps

# Backend
curl http://localhost:3000/health

# Elasticsearch
curl http://localhost:9200

# ChromaDB
curl http://localhost:8000/api/v1/heartbeat

# Frontend
curl http://localhost:5173
```

### View logs
```bash
# Elasticsearch
docker logs elasticsearch -f

# ChromaDB
docker logs chromadb -f

# Backend
# (visible in terminal where you ran npm run dev)

# Frontend
# (visible in terminal where you ran npm run dev)
```

### Test email categorization manually
```bash
# Use Postman or curl
curl -X POST http://localhost:3000/api/emails/test-categorize \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Interested in your product",
    "body": "I would like to learn more",
    "from": "test@example.com"
  }'
```

---

## 🆘 Getting Help

### Before asking for help, gather:
1. **Error message** (exact text)
2. **Backend logs** (copy last 50 lines)
3. **Docker status** (`docker ps` output)
4. **Environment** (OS, Node version, Docker version)
5. **What you tried** (steps to reproduce)

### Useful debugging info:
```bash
# System info
node --version
npm --version
docker --version
docker-compose --version

# Check .env (hide sensitive values!)
cat .env

# Check what's running
netstat -ano | findstr :3000
netstat -ano | findstr :5173
netstat -ano | findstr :9200
netstat -ano | findstr :8000
```

---

## ✅ Verification Steps

After fixing issues:
- [ ] Docker containers running (`docker ps`)
- [ ] Elasticsearch responding (`curl localhost:9200`)
- [ ] Backend running without errors
- [ ] Frontend accessible in browser
- [ ] Can see emails in dashboard
- [ ] Search works
- [ ] AI categorization works
- [ ] Can generate suggested replies

---

**Still stuck?** Check:
1. README.md for setup instructions
2. QUICKSTART.md for fast setup
3. Backend console logs for errors
4. Browser console (F12) for frontend errors
