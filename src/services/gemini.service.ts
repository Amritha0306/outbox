import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config';
import { EmailCategory } from '../types';

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;

  constructor() {
    this.genAI = new GoogleGenerativeAI(config.gemini.apiKey);
    // Use a supported model
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
  }

  async categorizeEmail(subject: string, body: string, from: string): Promise<EmailCategory> {
    try {
      const prompt = `Analyze this email and categorize it into exactly ONE of these categories:
- Interested
- Meeting Booked
- Not Interested
- Spam
- Out of Office

Email Details:
From: ${from}
Subject: ${subject}
Body: ${body.substring(0, 1000)}

Instructions:
- "Interested" = the sender shows interest in a product/service/proposal
- "Meeting Booked" = email confirms or schedules a meeting
- "Not Interested" = sender explicitly declines or shows no interest
- "Spam" = promotional, unsolicited, or junk email
- "Out of Office" = automated out-of-office reply

Respond with ONLY the category name, nothing else.`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const category = response.text().trim();

      const validCategories: EmailCategory[] = [
        'Interested',
        'Meeting Booked',
        'Not Interested',
        'Spam',
        'Out of Office',
      ];

      if (validCategories.includes(category as EmailCategory)) {
        return category as EmailCategory;
      }

      // Try to categorize based on content analysis if AI fails
      return this.categorizeByEmailContent(subject, body);
    } catch (error) {
      console.error('❌ Error categorizing email with Gemini:', error);
      // Fallback to content-based categorization
      return this.categorizeByEmailContent(subject, body);
    }
  }

  private categorizeByEmailContent(subject: string, body: string): EmailCategory {
    // Convert to lowercase for easier matching
    const lowerSubject = subject.toLowerCase();
    const lowerBody = body.toLowerCase();
    
    // Out of Office detection
    if (lowerSubject.includes('out of office') || 
        lowerBody.includes('out of office') || 
        lowerBody.includes('ooo') ||
        lowerBody.includes('away from desk')) {
      return 'Out of Office';
    }
    
    // Meeting Booked detection
    if (lowerBody.includes('meeting confirmed') || 
        lowerBody.includes('appointment confirmed') ||
        lowerBody.includes('calendar invite') ||
        lowerBody.includes('schedule for') ||
        lowerBody.includes('booked for')) {
      return 'Meeting Booked';
    }
    
    // Spam detection
    if (lowerBody.includes('unsubscribe') ||
        lowerBody.includes('click here') ||
        lowerBody.includes('limited time offer') ||
        lowerBody.includes('% off') ||
        lowerBody.includes('buy now')) {
      return 'Spam';
    }
    
    // Not Interested detection (check this before general interest)
    if (lowerBody.includes('not interested') ||
        lowerBody.includes('no thanks') ||
        lowerBody.includes('not for me') ||
        lowerBody.includes('please remove')) {
      return 'Not Interested';
    }
    
    // Interested detection
    if (lowerBody.includes('interested') ||
        lowerBody.includes('demo') ||
        lowerBody.includes('more information') ||
        lowerBody.includes('tell me more') ||
        lowerBody.includes('schedule a call')) {
      return 'Interested';
    }
    
    // Unsubscribe is a special case - could be either spam or not interested
    if (lowerBody.includes('unsubscribe')) {
      return 'Not Interested';
    }
    
    return 'Uncategorized';
  }

  async generateSuggestedReply(
    emailSubject: string,
    emailBody: string,
    context: string
  ): Promise<string> {
    try {
      // Improve the prompt to be more specific about using context
      const prompt = `You are an AI assistant helping to generate professional email replies.
      
Context/Knowledge Base:
${context}

Email to Reply To:
Subject: ${emailSubject}
Body: ${emailBody.substring(0, 1500)}

Instructions:
1. Analyze the email content carefully to understand the sender's intent
2. If the context contains relevant information (like calendar links, product details, etc.), incorporate it naturally into your response
3. Generate a professional, contextually appropriate reply that directly addresses the sender's message
4. Keep the tone friendly and business-appropriate
5. If this is about a job interview and the context mentions a calendar link, include that link in your response

Reply:`;

      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const reply = response.text().trim();
      
      // If the AI couldn't generate a proper reply, create one based on content
      if (!reply || reply.toLowerCase().includes('sorry') || reply.toLowerCase().includes('cannot')) {
        return this.generateFallbackReply(emailSubject, emailBody, context);
      }
      
      return reply;
    } catch (error) {
      console.error('❌ Error generating suggested reply:', error);
      return this.generateFallbackReply(emailSubject, emailBody, context);
    }
  }

  private generateFallbackReply(emailSubject: string, emailBody: string, context: string = ''): string {
    // Analyze email content to generate contextually relevant reply
    const lowerBody = emailBody.toLowerCase();
    const lowerSubject = emailSubject.toLowerCase();
    
    // Check for job interview context first (highest priority)
    if ((lowerBody.includes('interview') || lowerBody.includes('shortlisted') || lowerBody.includes('job')) && 
        (context.includes('calendar link') || context.includes('booking link'))) {
      return `Thank you for shortlisting my profile! I'm available for a technical interview. You can book a slot here: https://cal.com/example\n\nBest regards`;
    }
    
    // Check for common patterns in the email
    if (lowerBody.includes('interested') || lowerBody.includes('demo') || lowerBody.includes('meeting')) {
      // If context mentions calendar link, include it
      if (context.includes('calendar link') || context.includes('https://cal.com') || context.includes('booking link')) {
        const calendarLink = context.match(/https:\/\/[^\s]+/)?.[0] || 'https://cal.com/yourcompany/demo';
        return `Thank you for your interest! I'd be happy to schedule a demo or meeting to discuss this further.\n\nYou can book a slot at your convenience using this link: ${calendarLink}\n\nBest regards`;
      }
      return `Thank you for your interest! I'd be happy to schedule a demo or meeting to discuss this further.\n\nPlease let me know your availability in the coming week, and I'll send over a calendar invite.\n\nBest regards`;
    }
    
    if (lowerBody.includes('question') || lowerBody.includes('help') || lowerBody.includes('support')) {
      return `Thank you for reaching out. I'm here to help with any questions you might have.\n\nCould you please provide a bit more detail about what you need assistance with? I'll do my best to provide a comprehensive response.\n\nLooking forward to hearing from you.\n\nBest regards`;
    }
    
    if (lowerBody.includes('pricing') || lowerBody.includes('cost') || lowerBody.includes('price')) {
      // If context mentions pricing, include it
      if (context.includes('pricing plans') || context.includes('$')) {
        const pricingInfo = context.includes('Starter') ? 'We offer Starter ($49/mo), Professional ($99/mo), and Enterprise (custom pricing) plans.' : 
                           'Our pricing is flexible and tailored to different needs.';
        return `Thank you for your inquiry about pricing.

${pricingInfo} All plans include 24/7 support.

Would you like me to send you our complete pricing brochure, or do you have specific questions about our offerings?

Best regards`;
      }
      return `Thank you for your inquiry about pricing.

I'd be happy to provide you with detailed information about our pricing plans. Our team offers flexible options tailored to different needs.

Would you like me to send you our complete pricing brochure, or do you have specific questions about our offerings?

Best regards`;
    }
    
    if (lowerBody.includes('unsubscribe') || lowerBody.includes('remove') || lowerBody.includes('stop')) {
      return `I've received your request and will ensure you're removed from our mailing list immediately.

You won't receive any further communications from us. If you change your mind in the future, feel free to reach out.

Apologies for any inconvenience.

Best regards`;
    }
    
    if (lowerSubject.includes('out of office') || lowerBody.includes('out of office') || lowerBody.includes('ooo')) {
      return `Thank you for your email. I'm currently out of the office and will have limited access to email.\n\nI will return on [DATE] and will respond to your message as soon as possible upon my return.\n\nIf this is urgent, please contact [EMERGENCY_CONTACT] for immediate assistance.\n\nBest regards`;
    }
    
    // Generic professional response
    return `Thank you for your email. I've received your message and will review it shortly.\n\nI appreciate your reaching out and will get back to you with a more detailed response as soon as possible.\n\nBest regards`;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      // Note: Gemini embedding API endpoint
      // For now, we'll use a placeholder. In production, use the actual Gemini embedding API
      const embeddingModel = this.genAI.getGenerativeModel({ model: 'embedding-001' });
      const result = await embeddingModel.embedContent(text);
      return result.embedding.values;
    } catch (error) {
      console.error('❌ Error generating embedding:', error);
      // Return a dummy embedding if API fails
      return new Array(768).fill(0);
    }
  }
}
