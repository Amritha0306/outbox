export interface EmailAccount {
  id: string;
  host: string;
  port: number;
  user: string;
  password: string;
  tls: boolean;
}

export interface Email {
  id: string;
  accountId: string;
  messageId: string;
  subject: string;
  from: string;
  to: string[];
  cc?: string[];
  date: Date;
  body: string;
  bodyHtml?: string;
  folder: string;
  category?: EmailCategory;
  rawHeaders?: any;
  attachments?: any[];
  createdAt: Date;
}

export type EmailCategory = 
  | 'Interested' 
  | 'Meeting Booked' 
  | 'Not Interested' 
  | 'Spam' 
  | 'Out of Office' 
  | 'Uncategorized';

export interface EmailSearchQuery {
  query?: string;
  accountId?: string;
  folder?: string;
  category?: EmailCategory;
  from?: number;
  size?: number;
}

export interface SuggestedReply {
  emailId: string;
  reply: string;
  confidence: number;
}
