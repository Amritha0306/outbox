import { IncomingWebhook } from '@slack/webhook';
import axios from 'axios';
import { config } from '../config';
import { Email } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class NotificationService {
  private slackWebhook: IncomingWebhook | null = null;

  constructor() {
    // Only create Slack webhook if URL is properly configured (not a placeholder)
    if (config.notifications.slackWebhookUrl && !config.notifications.slackWebhookUrl.includes('your_slack_webhook_url_here')) {
      this.slackWebhook = new IncomingWebhook(config.notifications.slackWebhookUrl);
      console.log('✅ Slack webhook initialized');
    } else {
      console.log('⚠️  Slack webhook not configured or using placeholder URL');
    }
  }

  async sendNotifications(email: Email): Promise<void> {
    console.log(`🔔 Sending notifications for email: ${email.subject}`);
    
    const promises: Promise<any>[] = [];

    // Send Slack notification
    if (this.slackWebhook) {
      console.log('📤 Sending Slack notification...');
      promises.push(this.sendSlackNotification(email));
    } else {
      console.log('⏭️  Skipping Slack notification (not configured)');
    }

    // Send external webhook (only if URL is properly configured)
    if (config.notifications.externalWebhookUrl && !config.notifications.externalWebhookUrl.includes('your-unique-url')) {
      console.log('📤 Sending external webhook...');
      promises.push(this.sendExternalWebhook(email));
    } else {
      console.log('⏭️  Skipping external webhook (not configured)');
    }

    try {
      await Promise.all(promises);
      console.log('✅ All notifications sent successfully');
    } catch (error) {
      console.error('❌ Error sending notifications:', error);
    }
  }

  private async sendSlackNotification(email: Email): Promise<void> {
    try {
      if (!this.slackWebhook) {
        console.log('⏭️  Skipping Slack notification (webhook not initialized)');
        return;
      }

      // Truncate body to 200 characters
      const bodyPreview = email.body.substring(0, 200) + (email.body.length > 200 ? '...' : '');

      await this.slackWebhook.send({
        text: '🎯 Interested Lead Detected!',
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🎯 New Interested Lead!',
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*From:*\n${email.from}`,
              },
              {
                type: 'mrkdwn',
                text: `*Subject:*\n${email.subject}`,
              },
              {
                type: 'mrkdwn',
                text: `*Category:*\n${email.category}`,
              },
              {
                type: 'mrkdwn',
                text: `*Date:*\n${new Date(email.date).toLocaleString()}`,
              },
            ],
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Preview:*\n${bodyPreview}`,
            },
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: {
                  type: 'plain_text',
                  text: 'View Email',
                  emoji: true,
                },
                url: `http://localhost:${config.port}/api/emails/${email.id}`,
                style: 'primary',
              }
            ]
          },
          {
            type: 'context',
            elements: [
              {
                type: 'mrkdwn',
                text: `Message ID: ${email.messageId || 'N/A'}`,
              }
            ]
          }
        ],
      });

      console.log('✅ Slack notification sent successfully');
    } catch (error: any) {
      console.error('❌ Error sending Slack notification:', error);
      // Log additional error details
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
        console.error('Response headers:', error.response.headers);
      }
    }
  }

  private async sendExternalWebhook(email: Email): Promise<void> {
    // Implement retry logic with exponential backoff
    const maxRetries = 3;
    let retries = 0;
    
    while (retries <= maxRetries) {
      try {
        // Generate unique event ID for idempotency
        const eventId = uuidv4();
        
        // Truncate body to 200 characters
        const bodyPreview = email.body.substring(0, 200) + (email.body.length > 200 ? '...' : '');
        
        await axios.post(config.notifications.externalWebhookUrl, {
          id: email.id,
          from: email.from,
          to: email.to,
          subject: email.subject,
          body: bodyPreview,
          date: email.date,
          classification: 'interested',
          event_id: eventId
        }, {
          timeout: 5000 // 5 second timeout
        });

        console.log(`✅ External webhook triggered with event_id: ${eventId}`);
        return; // Success, exit the retry loop
      } catch (error) {
        retries++;
        if (retries > maxRetries) {
          console.error('❌ Error sending external webhook after max retries:', error);
          throw error; // Re-throw after max retries
        } else {
          console.warn(`⚠️  Webhook attempt ${retries} failed, retrying...`);
          // Exponential backoff: 1s, 2s, 4s
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 1000));
        }
      }
    }
  }
}