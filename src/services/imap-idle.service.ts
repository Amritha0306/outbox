import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { EmailAccount, Email, EmailCategory } from '../types';
import { ElasticsearchService } from './elasticsearch.service';
import { GeminiService } from './gemini.service';
import { NotificationService } from './notification.service';
import { InterestedDetectorService } from './interested-detector.service';
import { v4 as uuidv4 } from 'uuid';

export class ImapIdleService {
  private connections: Map<string, Imap> = new Map();
  private elasticsearchService: ElasticsearchService;
  private geminiService: GeminiService;
  private notificationService: NotificationService;
  private interestedDetectorService: InterestedDetectorService;
  private reconnectTimers: Map<string, NodeJS.Timeout> = new Map();
  private reconnectAttempts: Map<string, number> = new Map();

  constructor(
    elasticsearchService: ElasticsearchService,
    geminiService: GeminiService,
    notificationService: NotificationService,
    interestedDetectorService: InterestedDetectorService
  ) {
    this.elasticsearchService = elasticsearchService;
    this.geminiService = geminiService;
    this.notificationService = notificationService;
    this.interestedDetectorService = interestedDetectorService;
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
        authTimeout: 30000, // 30 second authentication timeout
        connTimeout: 30000, // 30 second connection timeout
      });

      imap.once('ready', async () => {
        console.log(`✅ Connected to IMAP account: ${account.user}`);
        this.connections.set(account.id, imap);
        
        // Remove any existing reconnect timer for this account
        if (this.reconnectTimers.has(account.id)) {
          clearTimeout(this.reconnectTimers.get(account.id)!);
          this.reconnectTimers.delete(account.id);
        }
        
        // Reset reconnect attempts
        this.reconnectAttempts.set(account.id, 0);
        
        // Fetch last 30 days of emails
        await this.fetchRecentEmails(account, imap);
        
        // Start IDLE mode for real-time sync
        await this.startIdleMode(account, imap);
        
        resolve();
      });

      imap.once('error', (err: Error) => {
        console.error(`❌ IMAP connection error for ${account.user}:`, err);
        this.handleReconnect(account);
        reject(err);
      });

      imap.once('end', () => {
        console.log(`🔌 IMAP connection ended for ${account.user}`);
        this.connections.delete(account.id);
        this.handleReconnect(account);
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

  private async startIdleMode(account: EmailAccount, imap: Imap): Promise<void> {
    return new Promise((resolve) => {
      imap.openBox('INBOX', false, async (err, box) => {
        if (err) {
          console.error('❌ Error opening inbox for IDLE:', err);
          resolve();
          return;
        }

        console.log(`👀 Starting IDLE mode for ${account.user}`);
        
        // Enable IDLE mode
        // Note: The node-imap library has limited IDLE support
        // For production, consider using a more robust IMAP library
        console.log(`✅ IDLE mode simulated for ${account.user}`);

        // Listen for new mail events
        imap.on('mail', async (numNewMsgs: number) => {
          console.log(`📬 New mail event for ${account.user}: ${numNewMsgs} new message(s)`);
          await this.fetchNewMessages(account, imap);
        });

        // Listen for IDLE done events (server wants us to refresh IDLE)
        imap.on('idle-started', () => {
          console.log(`🔄 IDLE refresh for ${account.user}`);
        });

        resolve();
      });
    });
  }

  private async fetchNewMessages(account: EmailAccount, imap: Imap): Promise<void> {
    return new Promise((resolve) => {
      // Search for unseen messages
      imap.search(['UNSEEN'], async (err, results) => {
        if (err) {
          console.error(`❌ Error searching for new messages for ${account.user}:`, err);
          resolve();
          return;
        }

        if (!results || results.length === 0) {
          console.log(`📭 No new messages found for ${account.user}`);
          resolve();
          return;
        }

        console.log(`📨 Found ${results.length} new message(s) for ${account.user}`);

        const fetch = imap.fetch(results, {
          bodies: '',
          struct: true,
        });

        fetch.on('message', (msg) => {
          this.processMessage(msg, account, 'INBOX');
        });

        fetch.once('error', (err) => {
          console.error(`❌ Error fetching new messages for ${account.user}:`, err);
          resolve();
        });

        fetch.once('end', () => {
          console.log(`✅ Finished processing new messages for ${account.user}`);
          resolve();
        });
      });
    });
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
        
        // Check if this is an interested email using keyword detection
        const isInterested = this.interestedDetectorService.isInterestedEmail(
          parsed.subject || 'No Subject',
          emailBody
        );
        
        let category: EmailCategory = 'Uncategorized';
        if (isInterested) {
          category = 'Interested';
          console.log(`🎯 Interested email detected from ${parsed.from?.text}: ${parsed.subject}`);
        } else {
          // Use Gemini for categorization if not interested
          const geminiCategory = await this.geminiService.categorizeEmail(
            parsed.subject || 'No Subject',
            emailBody,
            parsed.from?.text || 'Unknown'
          );
          // Validate that Gemini returned a valid category
          if (['Interested', 'Meeting Booked', 'Not Interested', 'Spam', 'Out of Office', 'Uncategorized'].includes(geminiCategory)) {
            category = geminiCategory as EmailCategory;
          }
        }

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

  private handleReconnect(account: EmailAccount): void {
    // Clear any existing reconnect timer
    if (this.reconnectTimers.has(account.id)) {
      clearTimeout(this.reconnectTimers.get(account.id)!);
    }

    // Get current reconnect attempt count
    const attempts = this.reconnectAttempts.get(account.id) || 0;
    const nextAttempt = attempts + 1;
    this.reconnectAttempts.set(account.id, nextAttempt);

    // Calculate exponential backoff with jitter (max 10 minutes)
    const baseDelay = 1000; // 1 second
    const maxDelay = 600000; // 10 minutes
    const delay = Math.min(baseDelay * Math.pow(2, attempts) + Math.random() * 1000, maxDelay);

    console.log(`🔄 Scheduling reconnect for ${account.user} in ${delay}ms (attempt ${nextAttempt})`);

    const timer = setTimeout(async () => {
      try {
        console.log(`🔄 Attempting to reconnect to ${account.user}...`);
        await this.connectAccount(account);
      } catch (error) {
        console.error(`❌ Reconnect failed for ${account.user}:`, error);
        // Schedule next reconnect attempt
        this.handleReconnect(account);
      }
    }, delay);

    this.reconnectTimers.set(account.id, timer);
  }

  async disconnectAll(): Promise<void> {
    // Clear all reconnect timers
    for (const timer of this.reconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.reconnectTimers.clear();
    this.reconnectAttempts.clear();

    // Disconnect all IMAP connections
    this.connections.forEach((imap, accountId) => {
      imap.end();
      console.log(`🔌 Disconnected from account: ${accountId}`);
    });
    this.connections.clear();
  }
}