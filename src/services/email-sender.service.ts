import nodemailer from 'nodemailer';
import { config } from '../config';
import { Email } from '../types';
import { ElasticsearchService } from './elasticsearch.service';
import { v4 as uuidv4 } from 'uuid';

// Type declaration for nodemailer
interface NodemailerTransporter {
  sendMail(mailOptions: any): Promise<any>;
  verify(): Promise<any>;
}

export class EmailSenderService {
  private transporter: NodemailerTransporter | null = null;
  private elasticsearchService: ElasticsearchService;

  constructor(elasticsearchService: ElasticsearchService) {
    this.elasticsearchService = elasticsearchService;
    this.initializeTransporter();
  }

  private initializeTransporter(): void {
    try {
      // Get email account configuration
      const emailAccount = config.emailAccounts[0]; // Use the first account for sending
      
      if (!emailAccount || !emailAccount.user || !emailAccount.password) {
        console.warn('⚠️  Email sender not configured - missing account credentials');
        return;
      }

      // Create transporter based on email provider
      if (emailAccount.user.includes('gmail.com')) {
        // Gmail configuration
        this.transporter = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 587,
          secure: false, // true for 465, false for other ports
          auth: {
            user: emailAccount.user,
            pass: emailAccount.password,
          },
          tls: {
            rejectUnauthorized: false,
          },
        });
      } else if (emailAccount.user.includes('outlook.com') || emailAccount.user.includes('hotmail.com')) {
        // Outlook/Hotmail configuration
        this.transporter = nodemailer.createTransport({
          host: 'smtp-mail.outlook.com',
          port: 587,
          secure: false,
          auth: {
            user: emailAccount.user,
            pass: emailAccount.password,
          },
          tls: {
            rejectUnauthorized: false,
          },
        });
      } else {
        // Generic SMTP configuration
        this.transporter = nodemailer.createTransport({
          host: emailAccount.host.replace('imap', 'smtp'), // Convert IMAP to SMTP
          port: emailAccount.port,
          secure: emailAccount.tls,
          auth: {
            user: emailAccount.user,
            pass: emailAccount.password,
          },
          tls: {
            rejectUnauthorized: false,
          },
        });
      }

      console.log('✅ Email sender service initialized');
    } catch (error) {
      console.error('❌ Error initializing email sender:', error);
    }
  }

  async sendEmail(
    to: string | string[],
    subject: string,
    body: string,
    from?: string
  ): Promise<boolean> {
    try {
      if (!this.transporter) {
        console.error('❌ Email transporter not initialized');
        return false;
      }

      // Get the sender from configuration if not provided
      const sender = from || config.emailAccounts[0]?.user || 'noreply@example.com';

      const mailOptions = {
        from: sender,
        to: Array.isArray(to) ? to.join(', ') : to,
        subject: subject,
        text: body,
        html: `<p>${body.replace(/\n/g, '<br>')}</p>`,
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('📧 Email sent successfully:', info.messageId);
      return true;
    } catch (error) {
      console.error('❌ Error sending email:', error);
      return false;
    }
  }

  async sendReplyToEmail(originalEmail: Email, replyBody: string): Promise<boolean> {
    try {
      if (!this.transporter) {
        console.error('❌ Email transporter not initialized');
        return false;
      }

      // Extract the sender's email address
      let toAddress = '';
      if (originalEmail.from.includes('<') && originalEmail.from.includes('>')) {
        // Format: "Name <email@example.com>"
        const match = originalEmail.from.match(/<(.+)>/);
        if (match && match[1]) {
          toAddress = match[1];
        }
      } else {
        // Format: "email@example.com"
        toAddress = originalEmail.from;
      }

      if (!toAddress) {
        console.error('❌ Could not extract recipient address from:', originalEmail.from);
        return false;
      }

      // Create reply subject
      const subject = originalEmail.subject.startsWith('Re:') 
        ? originalEmail.subject 
        : `Re: ${originalEmail.subject}`;

      // Send the email
      const success = await this.sendEmail(toAddress, subject, replyBody);
      
      if (success) {
        console.log(`✅ Reply sent to ${toAddress} for email ID: ${originalEmail.id}`);
        
        // Create sent email object
        const sentEmail: Email = {
          id: `sent_${uuidv4()}`,
          accountId: originalEmail.accountId,
          messageId: `sent_${uuidv4()}`,
          subject: subject,
          from: config.emailAccounts.find(acc => acc.id === originalEmail.accountId)?.user || 'noreply@example.com',
          to: [toAddress],
          date: new Date(),
          body: replyBody,
          folder: 'sent',
          category: 'Uncategorized',
          createdAt: new Date(),
        };
        
        // Index the sent email in Elasticsearch
        try {
          await this.elasticsearchService.indexEmail(sentEmail);
          console.log(`✅ Sent email indexed: ${sentEmail.subject}`);
        } catch (indexError) {
          console.error('❌ Error indexing sent email:', indexError);
        }
      }
      
      return success;
    } catch (error) {
      console.error('❌ Error sending reply:', error);
      return false;
    }
  }

  // Test the connection
  async verifyConnection(): Promise<boolean> {
    try {
      if (!this.transporter) {
        console.error('❌ Email transporter not initialized');
        return false;
      }

      await this.transporter.verify();
      console.log('✅ SMTP connection verified');
      return true;
    } catch (error) {
      console.error('❌ SMTP connection failed:', error);
      return false;
    }
  }
}