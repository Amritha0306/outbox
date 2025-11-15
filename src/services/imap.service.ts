import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { EmailAccount, Email } from '../types';
import { ElasticsearchService } from './elasticsearch.service';
import { GeminiService } from './gemini.service';
import { NotificationService } from './notification.service';
import { v4 as uuidv4 } from 'uuid';

export class ImapService {
  private connections: Map<string, Imap> = new Map();
  private elasticsearchService: ElasticsearchService;
  private geminiService: GeminiService;
  private notificationService: NotificationService;

  constructor(
    elasticsearchService: ElasticsearchService,
    geminiService: GeminiService,
    notificationService: NotificationService
  ) {
    this.elasticsearchService = elasticsearchService;
    this.geminiService = geminiService;
    this.notificationService = notificationService;
  }

  async connectAccount(account: EmailAccount): Promise<void> {
    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.user,
        password: account.password,
        host: account.host,
        port: account.port,
        tls: account.tls,
        tlsOptions: { rejectUnauthorized: false },
      });

      imap.once('ready', async () => {
        console.log(`✅ Connected to IMAP account: ${account.user}`);
        this.connections.set(account.id, imap);
        
        // Fetch last 30 days of emails
        await this.fetchRecentEmails(account, imap);
        
        // Start IDLE mode for real-time sync
        this.startIdleMode(account, imap);
        
        resolve();
      });

      imap.once('error', (err: Error) => {
        console.error(`❌ IMAP connection error for ${account.user}:`, err);
        reject(err);
      });

      imap.once('end', () => {
        console.log(`🔌 IMAP connection ended for ${account.user}`);
        this.connections.delete(account.id);
      });

      imap.connect();
    });
  }

  private async fetchRecentEmails(account: EmailAccount, imap: Imap): Promise<void> {
    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', false, (err, box) => {
        if (err) {
          console.error('❌ Error opening inbox:', err);
          reject(err);
          return;
        }

        // Calculate date 30 days ago
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        // Format date as DD-MMM-YYYY for IMAP search
        const dateStr = thirtyDaysAgo.getDate() + '-' + 
                       thirtyDaysAgo.toLocaleString('en', { month: 'short' }) + '-' + 
                       thirtyDaysAgo.getFullYear();
        console.log(`📅 Fetching emails since: ${dateStr}`);

        // Search for emails from last 30 days
        imap.search(['ALL', ['SINCE', dateStr]], async (err, results) => {
          if (err) {
            console.error('❌ Error searching emails:', err);
            reject(err);
            return;
          }

          if (results.length === 0) {
            console.log(`📭 No emails found in last 30 days for ${account.user}`);
            resolve();
            return;
          }

          console.log(`📬 Found ${results.length} emails to process for ${account.user}`);

          const fetch = imap.fetch(results, {
            bodies: '',
            struct: true,
          });

          fetch.on('message', (msg, seqno) => {
            this.processMessage(msg, account, 'INBOX');
          });

          fetch.once('error', (err) => {
            console.error('❌ Fetch error:', err);
            reject(err);
          });

          fetch.once('end', () => {
            console.log(`✅ Finished fetching recent emails for ${account.user}`);
            resolve();
          });
        });
      });
    });
  }

  private startIdleMode(account: EmailAccount, imap: Imap): void {
    // Note: The node-imap library has limited IDLE support
    // For MVP, we'll use periodic polling as fallback
    // In production, consider using imap-simple or custom IDLE implementation
    
    console.log(`👀 Email monitoring active for ${account.user}`);
    console.log(`💡 Send yourself an email to test real-time processing`);
    
    // Set up polling every 30 seconds as fallback
    setInterval(() => {
      imap.openBox('INBOX', false, (err, box) => {
        if (err) return;
        
        // Check for new emails
        imap.search(['UNSEEN'], (err, results) => {
          if (err || !results || results.length === 0) return;
          
          console.log(`📨 Found ${results.length} new email(s) for ${account.user}`);
          
          const fetch = imap.fetch(results, {
            bodies: '',
            struct: true,
            markSeen: true,
          });

          fetch.on('message', (msg) => {
            this.processMessage(msg, account, 'INBOX');
          });
        });
      });
    }, 30000); // Check every 30 seconds
  }

  private async processMessage(msg: any, account: EmailAccount, folder: string): Promise<void> {
    msg.on('body', async (stream: any) => {
      try {
        const parsed = await simpleParser(stream);
        
        // Check if email already exists
        const messageId = parsed.messageId || uuidv4();
        const exists = await this.elasticsearchService.emailExists(messageId, account.id);
        
        if (exists) {
          console.log(`⏭️  Email already indexed: ${parsed.subject}`);
          return;
        }

        const emailBody = parsed.text || parsed.html || '';
        
        // Categorize email using Gemini
        const category = await this.geminiService.categorizeEmail(
          parsed.subject || 'No Subject',
          emailBody,
          parsed.from?.text || 'Unknown'
        );

        const toAddresses: string[] = [];
        if (parsed.to) {
          const toValue = (parsed.to as any).value;
          if (Array.isArray(toValue)) {
            toAddresses.push(...toValue.map((t: any) => t.address || ''));
          }
        }

        let ccAddresses: string[] | undefined = undefined;
        if (parsed.cc) {
          const ccValue = (parsed.cc as any).value;
          if (Array.isArray(ccValue)) {
            ccAddresses = ccValue.map((c: any) => c.address || '');
          }
        }

        const email: Email = {
          id: uuidv4(),
          accountId: account.id,
          messageId,
          subject: parsed.subject || 'No Subject',
          from: parsed.from?.text || 'Unknown',
          to: toAddresses,
          cc: ccAddresses,
          date: parsed.date || new Date(),
          body: emailBody,
          bodyHtml: typeof parsed.html === 'string' ? parsed.html : undefined,
          folder,
          category,
          attachments: parsed.attachments,
          createdAt: new Date(),
        };

        // Index email in Elasticsearch
        await this.elasticsearchService.indexEmail(email);

        // Send notifications if categorized as "Interested"
        if (category === 'Interested') {
          await this.notificationService.sendNotifications(email);
        }

        console.log(`✅ Processed email: ${email.subject} [${category}]`);
      } catch (error) {
        console.error('❌ Error processing message:', error);
      }
    });
  }

  async disconnectAll(): Promise<void> {
    this.connections.forEach((imap, accountId) => {
      imap.end();
      console.log(`🔌 Disconnected from account: ${accountId}`);
    });
    this.connections.clear();
  }
}
