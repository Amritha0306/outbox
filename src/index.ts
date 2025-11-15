import express from 'express';
import cors from 'cors';
import { config } from './config';
import { ElasticsearchService } from './services/elasticsearch.service';
import { GeminiService } from './services/gemini.service';
import { NotificationService } from './services/notification.service';
import { VectorService } from './services/vector.service';
import { ImapService } from './services/imap.service';
import { ImapIdleService } from './services/imap-idle.service';
import { createEmailRoutes } from './routes/emails.routes';
import { createKnowledgeRoutes } from './routes/knowledge.routes';
import { EmailSenderService } from './services/email-sender.service';

class Application {
  private app: express.Application;
  private elasticsearchService: ElasticsearchService;
  private geminiService: GeminiService;
  private notificationService: NotificationService;
  private vectorService: VectorService;
  private emailSenderService: EmailSenderService;
  private imapService: ImapService | null = null;
  private imapIdleService: ImapIdleService | null = null;

  constructor() {
    this.app = express();
    this.elasticsearchService = new ElasticsearchService();
    this.geminiService = new GeminiService();
    this.notificationService = new NotificationService();
    this.vectorService = new VectorService(this.geminiService);
    this.emailSenderService = new EmailSenderService(this.elasticsearchService);
    // Initialize the appropriate IMAP service based on configuration
    if (config.enableImapIdle) {
      const { InterestedDetectorService } = require('./services/interested-detector.service');
      const interestedDetectorService = new InterestedDetectorService();
      this.imapIdleService = new ImapIdleService(
        this.elasticsearchService,
        this.geminiService,
        this.notificationService,
        interestedDetectorService
      );
    } else {
      this.imapService = new ImapService(
        this.elasticsearchService,
        this.geminiService,
        this.notificationService
      );
    }

    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private setupRoutes(): void {
    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
      });
    });

    // API routes
    this.app.use('/api/emails', createEmailRoutes(
      this.elasticsearchService,
      this.geminiService,
      this.vectorService,
      this.notificationService,
      this.emailSenderService
    ));
    this.app.use('/api/knowledge', createKnowledgeRoutes(this.vectorService));

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        message: 'Onebox Email Aggregator API',
        version: '1.0.0',
        endpoints: {
          health: '/health',
          emails: {
            search: 'GET /api/emails/search',
            getById: 'GET /api/emails/:emailId',
            updateCategory: 'PATCH /api/emails/:emailId/category',
            suggestReply: 'POST /api/emails/:emailId/suggest-reply',
            sendReply: 'POST /api/emails/:emailId/send-reply',
          },
          knowledge: {
            add: 'POST /api/knowledge/add',
            search: 'POST /api/knowledge/search',
          },
        },
      });
    });
  }

  async initialize(): Promise<void> {
    try {
      console.log('🚀 Starting Onebox Email Aggregator...\n');

      // Initialize Elasticsearch
      console.log('📊 Initializing Elasticsearch...');
      await this.elasticsearchService.initialize();

      // Initialize ChromaDB (for RAG feature)
      console.log('🧠 Initializing ChromaDB for RAG...');
      await this.vectorService.initialize();

      // Connect to email accounts
      console.log('📧 Connecting to email accounts...');
      for (const account of config.emailAccounts) {
        try {
          if (config.enableImapIdle && this.imapIdleService) {
            await this.imapIdleService.connectAccount(account);
          } else if (this.imapService) {
            await this.imapService.connectAccount(account);
          }
        } catch (error) {
          console.error(`❌ Failed to connect to ${account.user}, continuing with other accounts...`);
        }
      }

      console.log('\n✅ All services initialized successfully!\n');
    } catch (error) {
      console.error('❌ Initialization failed:', error);
      throw error;
    }
  }

  async start(): Promise<void> {
    await this.initialize();

    this.app.listen(config.port, () => {
      console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🚀 Onebox Email Aggregator MVP is running!              ║
║                                                            ║
║   📡 Server: http://localhost:${config.port}                      ║
║   📊 Elasticsearch: ${config.elasticsearch.node}             ║
║   🧠 ChromaDB: http://${config.chromadb.host}:${config.chromadb.port}              ║
║                                                            ║
║   📧 Email Accounts: ${config.emailAccounts.length} connected                    ║
║   🤖 AI: Gemini (categorization + RAG)                    ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\n🛑 Shutting down gracefully...');
      if (config.enableImapIdle && this.imapIdleService) {
        await this.imapIdleService.disconnectAll();
      } else if (this.imapService) {
        await this.imapService.disconnectAll();
      }
      process.exit(0);
    });
  }
}

// Start the application
const app = new Application();
app.start().catch((error) => {
  console.error('❌ Failed to start application:', error);
  process.exit(1);
});

