import { Router, Request, Response } from 'express';
import { ElasticsearchService } from '../services/elasticsearch.service';
import { GeminiService } from '../services/gemini.service';
import { VectorService } from '../services/vector.service';
import { NotificationService } from '../services/notification.service';
import { EmailSenderService } from '../services/email-sender.service';

export function createEmailRoutes(
  elasticsearchService: ElasticsearchService,
  geminiService: GeminiService,
  vectorService: VectorService,
  notificationService: NotificationService,
  emailSenderService: EmailSenderService
): Router {
  const router = Router();

  // Search emails
  router.get('/search', async (req: Request, res: Response) => {
    try {
      const { query, accountId, folder, category, from, size } = req.query;

      const emails = await elasticsearchService.searchEmails({
        query: query as string,
        accountId: accountId as string,
        folder: folder as string,
        category: category as any,
        from: from ? parseInt(from as string) : 0,
        size: size ? parseInt(size as string) : 50,
      });

      res.json({
        success: true,
        count: emails.length,
        emails,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // Get email by ID
  router.get('/:emailId', async (req: Request, res: Response) => {
    try {
      const { emailId } = req.params;
      const email = await elasticsearchService.getEmailById(emailId);

      if (!email) {
        return res.status(404).json({
          success: false,
          error: 'Email not found',
        });
      }

      res.json({
        success: true,
        email,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // Update email category
  router.patch('/:emailId/category', async (req: Request, res: Response) => {
    try {
      const { emailId } = req.params;
      const { category } = req.body;

      if (!category) {
        return res.status(400).json({
          success: false,
          error: 'Category is required',
        });
      }

      // Get the current email before updating
      const email = await elasticsearchService.getEmailById(emailId);
      
      if (!email) {
        return res.status(404).json({
          success: false,
          error: 'Email not found',
        });
      }

      // Update the email category
      await elasticsearchService.updateEmailCategory(emailId, category);

      // Send notifications if category is changed to "Interested"
      if (category === 'Interested') {
        // Update the email object with the new category for notification
        email.category = category;
        await notificationService.sendNotifications(email);
      }

      res.json({
        success: true,
        message: 'Email category updated',
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // Send reply to email
  router.post('/:emailId/send-reply', async (req: Request, res: Response) => {
    try {
      const { emailId } = req.params;
      const { replyBody } = req.body;

      if (!replyBody) {
        return res.status(400).json({
          success: false,
          error: 'Reply body is required',
        });
      }

      // Get the original email
      const email = await elasticsearchService.getEmailById(emailId);

      if (!email) {
        return res.status(404).json({
          success: false,
          error: 'Email not found',
        });
      }

      // Send the reply
      const success = await emailSenderService.sendReplyToEmail(email, replyBody);

      if (success) {
        res.json({
          success: true,
          message: 'Reply sent successfully',
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to send reply',
        });
      }
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // Generate suggested reply
  router.post('/:emailId/suggest-reply', async (req: Request, res: Response) => {
    try {
      const { emailId } = req.params;
      const email = await elasticsearchService.getEmailById(emailId);

      if (!email) {
        return res.status(404).json({
          success: false,
          error: 'Email not found',
        });
      }

      // Search for relevant context from knowledge base
      const context = await vectorService.searchRelevantContext(
        `${email.subject} ${email.body.substring(0, 500)}`
      );

      // Generate reply using Gemini with RAG
      const suggestedReply = await geminiService.generateSuggestedReply(
        email.subject,
        email.body,
        context
      );

      res.json({
        success: true,
        emailId,
        suggestedReply,
        contextUsed: context,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  return router;
}