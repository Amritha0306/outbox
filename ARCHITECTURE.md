# 🏗️ ARCHITECTURE OVERVIEW

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          USER'S EMAIL ACCOUNTS                       │
│                   (Gmail, Outlook, etc. - IMAP Enabled)             │
└────────────────────┬────────────────────────────────────────────────┘
                     │
                     │ IMAP IDLE (Port 993 TLS)
                     │ Persistent Connections
                     │ Real-time Push
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        IMAP SERVICE (Node.js)                        │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  • Connects to multiple IMAP accounts                        │  │
│  │  • Fetches last 30 days on initial connection               │  │
│  │  • Maintains persistent IDLE connections                     │  │
│  │  • Processes new emails instantly (no polling)               │  │
│  │  • Parses email with mailparser                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────┬─────────────────────────────────────────────────────────┘
            │
            │ Parsed Email Object
            │
            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      GEMINI AI SERVICE                               │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Model: gemini-2.0-flash-exp                                 │  │
│  │  • Analyzes: subject + body + sender                         │  │
│  │  • Categorizes into:                                         │  │
│  │    - Interested                                              │  │
│  │    - Meeting Booked                                          │  │
│  │    - Not Interested                                          │  │
│  │    - Spam                                                    │  │
│  │    - Out of Office                                           │  │
│  │  • Returns category in <3 seconds                            │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────┬─────────────────────────────────────────────────────────┘
            │
            │ Email + AI Category
            │
            ├─────────────────────────────────────────────────────────┐
            │                                                         │
            ▼                                                         │
┌────────────────────────────┐                                        │
│   NOTIFICATION SERVICE     │                                        │
│  ┌──────────────────────┐  │                                        │
│  │ If category ==       │  │                                        │
│  │ "Interested"         │  │                                        │
│  │                      │  │                                        │
│  │ ├─► Slack Webhook    │  │                                        │
│  │ └─► External Webhook │  │                                        │
│  └──────────────────────┘  │                                        │
└────────────────────────────┘                                        │
                                                                      │
                                                                      ▼
                                                    ┌──────────────────────────────┐
                                                    │   ELASTICSEARCH SERVICE      │
                                                    │  ┌────────────────────────┐  │
                                                    │  │ Index: emails          │  │
                                                    │  │ • Full-text search     │  │
                                                    │  │ • Filter by account    │  │
                                                    │  │ • Filter by folder     │  │
                                                    │  │ • Filter by category   │  │
                                                    │  │ • Fast retrieval       │  │
                                                    │  └────────────────────────┘  │
                                                    └──────────────┬───────────────┘
                                                                   │
                                                                   │ Query/Index
                                                                   │
                                                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          REST API (Express)                          │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  GET  /api/emails/search                - Search emails      │  │
│  │  GET  /api/emails/:id                   - Get email detail   │  │
│  │  PATCH /api/emails/:id/category         - Update category    │  │
│  │  POST /api/emails/:id/suggest-reply     - Generate AI reply  │  │
│  │  POST /api/knowledge/add                - Add knowledge      │  │
│  │  POST /api/knowledge/search             - Search knowledge   │  │
│  └──────────────────────────────────────────────────────────────┘  │
└───────────┬─────────────────────────────────────────────────────────┘
            │
            │ HTTP/REST
            │
            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      REACT FRONTEND (Vite)                           │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  • Email list view                                           │  │
│  │  • Search bar (full-text)                                    │  │
│  │  • Filters: account, folder, category                        │  │
│  │  • Email detail modal                                        │  │
│  │  • AI suggested reply button                                 │  │
│  │  • Real-time updates                                         │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
            ▲
            │
            │ Browser Access
            │
      ┌──────────┐
      │   USER   │
      └──────────┘


┌──────────────────────────────────────────────────────────────────┐
│           RAG FEATURE (AI Suggested Replies)                      │
│                                                                   │
│   Email Request for Reply                                        │
│         │                                                         │
│         ▼                                                         │
│   ┌────────────────┐                                             │
│   │ Extract query  │                                             │
│   │ from email     │                                             │
│   └────┬───────────┘                                             │
│        │                                                          │
│        │ "interested in pricing"                                 │
│        │                                                          │
│        ▼                                                          │
│   ┌────────────────────────────┐                                 │
│   │  GEMINI EMBEDDING SERVICE  │                                 │
│   │  Model: embedding-001      │                                 │
│   │  Converts text to vector   │                                 │
│   └────────┬───────────────────┘                                 │
│            │                                                      │
│            │ Vector [768 dimensions]                             │
│            │                                                      │
│            ▼                                                      │
│   ┌────────────────────────────┐                                 │
│   │      CHROMADB (Vector)     │                                 │
│   │  ┌──────────────────────┐  │                                 │
│   │  │ Knowledge Base:      │  │                                 │
│   │  │ • Pricing info       │  │                                 │
│   │  │ • Meeting links      │  │
│   │  │ • Product features   │  │                                 │
│   │  │ • Support docs       │  │                                 │
│   │  └──────────────────────┘  │                                 │
│   │  Semantic search (top 3)   │                                 │
│   └────────┬───────────────────┘                                 │
│            │                                                      │
│            │ Relevant context retrieved                          │
│            │                                                      │
│            ▼                                                      │
│   ┌────────────────────────────┐                                 │
│   │   GEMINI REPLY GENERATOR   │                                 │
│   │   Model: gemini-2.0-flash-exp │                                 │
│   │   Input: email + context   │                                 │
│   │   Output: smart reply      │                                 │
│   └────────┬───────────────────┘                                 │
│            │                                                      │
│            ▼                                                      │
│   ┌────────────────────────────┐                                 │
│   │  FALLBACK REPLY GENERATOR  │                                 │
│   │  Content-based templates   │                                 │
│   │  When AI fails             │                                 │
│   └────────┬───────────────────┘                                 │
│            │                                                      │
│            ▼                                                      │
│      Suggested Reply                                             │
│      (AI-generated or fallback)                                  │
│      (includes relevant info                                     │
│       from knowledge base when possible)                         │
└──────────────────────────────────────────────────────────────────┘
```

## Component Breakdown

### 1. IMAP Service
**Technology:** `node-imap`, `mailparser`
**Responsibility:**
- Establish persistent IMAP IDLE connections
- Fetch historical emails (30 days)
- Listen for new emails in real-time
- Parse email structure and content
- Deduplicate emails

### 2. Gemini AI Service
**Technology:** `@google/generative-ai`
**Models Used:**
- `gemini-2.0-flash-exp` - Text generation (categorization + replies)
- `embedding-001` - Vector embeddings

**Responsibilities:**
- Categorize every email
- Generate embeddings for RAG
- Create suggested replies
- Fallback content analysis for categorization and replies

### 3. Elasticsearch Service
**Technology:** `@elastic/elasticsearch`
**Responsibilities:**
- Index all emails
- Full-text search
- Filter and aggregate
- Fast retrieval

### 4. Notification Service
**Technology:** `@slack/webhook`, `axios`
**Responsibilities:**
- Send Slack notifications
- Trigger external webhooks
- Format rich messages

### 5. Vector Service (RAG)
**Technology:** `chromadb`
**Responsibilities:**
- Store knowledge base embeddings
- Semantic search
- Context retrieval for AI replies

### 6. REST API
**Technology:** `express`, `cors`
**Responsibilities:**
- Expose HTTP endpoints
- Handle requests/responses
- Route to services
- Error handling

### 7. React Frontend
**Technology:** `react`, `vite`, `axios`
**Responsibilities:**
- Display emails
- Search interface
- Filters
- Detail views
- AI reply generation

## Data Flow Examples

### Example 1: New Email Arrives
```
1. Email received by mail server
2. IMAP IDLE detects new email instantly
3. IMAP Service fetches and parses email
4. Gemini categorizes email → "Interested"
5. Email indexed in Elasticsearch
6. Notification Service sends Slack message
7. Webhook triggered to external URL
8. Frontend polls or refreshes, sees new email
```

### Example 2: User Searches Emails
```
1. User types "pricing" in search bar
2. Frontend sends GET /api/emails/search?query=pricing
3. REST API calls Elasticsearch Service
4. Elasticsearch searches subject + body fields
5. Results returned sorted by relevance
6. Frontend displays matching emails
```

### Example 3: Generate AI Reply
```
1. User clicks "Generate Reply" on email
2. Frontend sends POST /api/emails/:id/suggest-reply
3. REST API retrieves email from Elasticsearch
4. Vector Service searches ChromaDB with email content
5. Top 3 relevant knowledge entries retrieved
6. Gemini generates reply using email + context
7. Reply returned to frontend
8. User sees suggested reply
```

## Technology Choices Rationale

| Component | Technology | Why? |
|-----------|-----------|------|
| **Email Sync** | IMAP IDLE | Real-time push, no polling overhead |
| **Search** | Elasticsearch | Fast full-text search, scalable |
| **AI** | Gemini | Required (no OpenAI), powerful, affordable |
| **Vector DB** | ChromaDB | Simple RAG implementation, local-first |
| **Backend** | Node.js + TypeScript | Fast async I/O, type safety |
| **Frontend** | React + Vite | Fast dev experience, component-based |
| **Containerization** | Docker Compose | Easy local setup, production-ready |

## Scalability Considerations

### Current MVP (1-2 accounts)
- Single Node.js process
- Single Elasticsearch instance
- Local ChromaDB
- **Handles:** ~10K emails, 2-5 accounts

### Production Scale (10+ accounts)
- Cluster Node.js with PM2
- Elasticsearch cluster (3+ nodes)
- Managed ChromaDB (Chroma Cloud)
- Redis for caching
- **Handles:** 100K+ emails, 50+ accounts

## Security Architecture

### Current Implementation
- Environment variables for secrets
- IMAP over TLS (port 993)
- CORS enabled for frontend
- No authentication on API (MVP only)

### Production Additions Needed
- JWT authentication
- Rate limiting
- Input validation
- HTTPS/SSL
- Database encryption
- OAuth for email access
- API key management

## Monitoring & Observability

### Current Logging
- Console logs with emoji indicators
- Error logging
- Connection status

### Production Additions Needed
- Structured logging (Winston)
- Error tracking (Sentry)
- Metrics (Prometheus)
- Dashboards (Grafana)
- Email sync health checks
- AI API quota monitoring

---

**Architecture Status:** Production-ready for MVP scale
**Next Steps:** Add authentication, monitoring, and scale infrastructure
