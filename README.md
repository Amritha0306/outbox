# 📧 Onebox Email Aggregator MVP

A ReachInbox-style email aggregator with AI-powered categorization, real-time sync, and smart reply suggestions using Google Gemini.

## 🎯 Overview

This system connects to multiple IMAP email accounts, syncs emails in real-time using IMAP IDLE, stores them in Elasticsearch for fast searching, and automatically categorizes emails using Google Gemini AI. When an interested lead is detected, it triggers Slack notifications and external webhooks. Additionally, it features RAG-powered AI reply suggestions.

## 🏗️ Architecture

```
┌─────────────────┐
│   Email IMAP    │
│    Accounts     │
└────────┬────────┘
         │ IMAP IDLE (Real-time)
         ▼
┌─────────────────┐       ┌──────────────┐
│  IMAP Service   │──────▶│   Gemini AI  │
│ (Real-time Sync)│       │(Categorize)  │
└────────┬────────┘       └──────────────┘
         │
         ▼
┌─────────────────┐       ┌──────────────┐
│ Elasticsearch   │◀─────▶│  REST API    │
│  (Search/Store) │       │   (Express)  │
└─────────────────┘       └──────┬───────┘
                                 │
         ┌───────────────────────┼───────────────────┐
         ▼                       ▼                   ▼
┌─────────────────┐   ┌──────────────┐   ┌──────────────┐
│  React Frontend │   │    Slack     │   │   ChromaDB   │
│   (Dashboard)   │   │ Notifications│   │  (RAG/Vector)│
└─────────────────┘   └──────────────┘   └──────────────┘
```

## ✨ Features

### ✅ Implemented

1. **Real-Time Email Sync**
   - IMAP IDLE persistent connections (no polling/cron)
   - Fetches last 30 days of emails on initial connection
   - Instantly processes new emails as they arrive
   - Supports multiple accounts (minimum 2)
   - Configurable IDLE mode (ENABLE_IMAP_IDLE=true/false)

2. **Elasticsearch Storage**
   - Fast full-text search across subject, body, sender
   - Filter by account, folder, category
   - Indexes all email metadata and content

3. **AI-Powered Categorization (Gemini)**
   - Automatically categorizes emails into:
     - Interested
     - Meeting Booked
     - Not Interested
     - Spam
     - Out of Office
   - Manual re-categorization via API

4. **Slack + Webhook Notifications**
   - Sends Slack notification when email is categorized as "Interested"
   - Triggers external webhook (webhook.site compatible)
   - Rich formatted messages with email details
   - Retry mechanism with exponential backoff

5. **Frontend Dashboard**
   - Email list view with filters
   - Search functionality
   - Email detail modal
   - Category badges
   - Account/folder filtering

6. **AI-Powered Suggested Replies (RAG)**
   - Vector database (ChromaDB) for knowledge base
   - Gemini embeddings + RAG
   - Context-aware reply generation
   - Fallback reply generation based on email content analysis
   - Sample knowledge base pre-seeded

7. **Enhanced AI Categorization**
   - Improved fallback categorization based on content analysis
   - More robust error handling for AI service issues
   - Priority-based categorization logic to prevent conflicts

8. **Interested Email Detection**
   - Pluggable rule-based detector for "Interested" emails
   - Configurable keywords/regex patterns
   - Default keywords: interested, i'm interested, count me in, yes please, sign me up, sounds good, i would like to
   - High-priority detection that bypasses Gemini categorization

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose
- Gemini API Key ([Get it here](https://makersuite.google.com/app/apikey))
- Email account credentials (IMAP enabled)
- Slack Webhook URL (optional)

### Step 1: Clone and Setup

```bash
# Navigate to project directory
cd outboxexp

# Copy environment template
cp .env.example .env
```

### Step 2: Configure Environment

Edit `.env` file with your credentials:

```env
# Server Configuration
ENABLE_IMAP_IDLE=true  # Enable IMAP IDLE mode (true/false)

# Gemini API Key (REQUIRED)
GEMINI_API_KEY=your_gemini_api_key_here

# Email Account 1
EMAIL_1_HOST=imap.gmail.com
EMAIL_1_PORT=993
EMAIL_1_USER=your-email@gmail.com
EMAIL_1_PASSWORD=your-app-password
EMAIL_1_TLS=true

# Email Account 2
EMAIL_2_HOST=imap.outlook.com
EMAIL_2_PORT=993
EMAIL_2_USER=your-email@outlook.com
EMAIL_2_PASSWORD=your-password
EMAIL_2_TLS=true

# Slack Webhook (Optional)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL

# External Webhook (Optional)
WEBHOOK_URL=https://webhook.site/your-unique-url

# Interested Detection Keywords (comma-separated)
INTERESTED_KEYWORDS=interested,i'm interested,count me in,yes please,sign me up,sounds good,i would like to
```

**Note for Gmail users:** Use an [App Password](https://support.google.com/accounts/answer/185833), not your regular password.

### Step 3: Start Services

```bash
# Start Elasticsearch and ChromaDB
docker-compose up -d

# Wait ~30 seconds for Elasticsearch to be ready
# Verify services are running:
# Elasticsearch: http://localhost:9200
# ChromaDB: http://localhost:8000
```

### Step 4: Install & Run Backend

```bash
# Install backend dependencies
npm install

# Start backend server
npm run dev
```

The backend will:
- Initialize Elasticsearch index
- Connect to ChromaDB and seed knowledge base
- Connect to IMAP accounts
- Start listening on http://localhost:3000

### Step 5: Install & Run Frontend

```bash
# Open new terminal
cd frontend

# Install frontend dependencies
npm install

# Start frontend dev server
npm run dev
```

Frontend will be available at: http://localhost:5173

## 📡 API Endpoints

### Email Operations

```bash
# Search emails
GET /api/emails/search?query=interested&category=Interested

# Get email by ID
GET /api/emails/:emailId

# Update email category
PATCH /api/emails/:emailId/category
Body: { "category": "Interested" }

# Generate AI reply (RAG)
POST /api/emails/:emailId/suggest-reply
```

### Knowledge Base (RAG)

```bash
# Add knowledge entry
POST /api/knowledge/add
Body: { "text": "Product pricing info..." }

# Search knowledge base
POST /api/knowledge/search
Body: { "query": "pricing", "topK": 3 }
```

### Health Check

```bash
GET /health
```

## 🧪 Testing with Postman

Import `postman_collection.json` into Postman to test all API endpoints.

```bash
# Collection includes:
- Health Check
- Search Emails (with filters)
- Get Email by ID
- Update Category
- Generate Suggested Reply
- Add/Search Knowledge Base
```

## 🤖 How Gemini is Used

### 1. Email Categorization
- Every new email is sent to Gemini with subject + body + sender
- Gemini analyzes context and assigns one category
- Prompt engineering ensures consistent categorization

### 2. Embeddings for RAG
- Knowledge base entries are converted to embeddings via Gemini
- Stored in ChromaDB vector database
- Enables semantic search for relevant context

### 3. Suggested Replies (RAG)
- Searches ChromaDB for relevant knowledge using email content
- Passes retrieved context + email to Gemini
- Generates contextually appropriate, professional reply

## 🎬 Demo Video

**To create your demo video, show:**

1. Starting Docker services
2. Backend connecting to email accounts
3. Frontend showing emails with AI categories
4. Search/filter functionality
5. Clicking email to see details
6. Generating AI suggested reply
7. Slack notification (if configured)
8. Testing API with Postman

**Recording tools:** OBS Studio, Loom, or built-in screen recording

## 🛠️ Troubleshooting

### Elasticsearch not starting?
```bash
# Check Docker logs
docker logs elasticsearch

# Increase Docker memory to 4GB+ in Docker Desktop settings
```

### IMAP connection failing?
- Gmail: Enable "Less secure app access" or use App Password
- Outlook: Enable IMAP in settings
- Check firewall/antivirus blocking port 993

### Gemini API errors?
- Verify API key is correct
- Check quota limits in Google AI Studio
- Ensure API is enabled for your project

### No emails showing?
- Check backend logs for IMAP connection success
- Verify emails exist in last 30 days
- Check Elasticsearch is running: `curl localhost:9200`

## 📂 Project Structure

```
outboxexp/
├── src/                      # Backend source
│   ├── config/              # Configuration
│   ├── services/            # Core services (IMAP, Gemini, etc.)
│   ├── routes/              # API routes
│   ├── types/               # TypeScript types
│   └── index.ts             # Main application
├── frontend/                # React frontend
│   ├── src/
│   │   ├── App.tsx         # Main component
│   │   └── index.css       # Styles
│   └── package.json
├── docker-compose.yml       # Elasticsearch + ChromaDB
├── postman_collection.json  # API testing
├── .env.example            # Environment template
└── README.md               # This file
```

## 🔐 Security Notes

- Never commit `.env` file to git
- Use App Passwords for email accounts
- Rotate API keys regularly
- IMAP passwords are stored in memory only
- Frontend uses proxy to hide API calls

## 🚢 Production Deployment

For production, consider:

1. **Backend**
   - Use PM2 or Docker for process management
   - Set up Elasticsearch cluster
   - Use managed ChromaDB (e.g., Chroma Cloud)
   - Add rate limiting and authentication

2. **Frontend**
   - Build: `npm run build`
   - Serve with Nginx or Vercel
   - Add authentication (OAuth)

3. **Infrastructure**
   - Use managed Elasticsearch (AWS OpenSearch, Elastic Cloud)
   - Set up monitoring (Prometheus, Grafana)
   - Configure SSL/TLS certificates

## 📊 Technology Stack

| Component | Technology |
|-----------|-----------|
| Backend | Node.js + TypeScript + Express |
| Email Sync | IMAP IDLE (node-imap) |
| Search | Elasticsearch |
| AI | Google Gemini (gemini-2.0-flash-exp) |
| Vector DB | ChromaDB |
| Frontend | React + Vite + TypeScript |
| Notifications | Slack Webhooks + Axios |
| Containerization | Docker + Docker Compose |

## 🎓 Learning Resources

- [IMAP IDLE RFC](https://www.rfc-editor.org/rfc/rfc2177)
- [Elasticsearch Node.js Client](https://www.elastic.co/guide/en/elasticsearch/client/javascript-api/current/index.html)
- [Google Gemini API Docs](https://ai.google.dev/docs)
- [ChromaDB Documentation](https://docs.trychroma.com/)
- [Retrieval-Augmented Generation (RAG)](https://research.ibm.com/blog/retrieval-augmented-generation-RAG)

## 📝 License

MIT License - See LICENSE file for details

## 🙌 Support

For issues or questions:
1. Check troubleshooting section above
2. Review backend logs in terminal
3. Check Docker container logs
4. Verify all services are running

---

**Built with ❤️ using Gemini AI - No OpenAI used!**
