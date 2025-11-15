import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000'),
  nodeEnv: process.env.NODE_ENV || 'development',
  enableImapIdle: process.env.ENABLE_IMAP_IDLE === 'true',
  
  elasticsearch: {
    node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200',
    indexName: 'emails',
  },
  
  gemini: {
    apiKey: process.env.GEMINI_API_KEY || '',
  },
  
  chromadb: {
    host: process.env.CHROMADB_HOST || 'localhost',
    port: parseInt(process.env.CHROMADB_PORT || '8000'),
  },
  
  notifications: {
    slackWebhookUrl: process.env.SLACK_WEBHOOK_URL || '',
    externalWebhookUrl: process.env.WEBHOOK_URL || '',
  },
  
  emailAccounts: [
    {
      id: 'account_1',
      host: process.env.EMAIL_1_HOST || '',
      port: parseInt(process.env.EMAIL_1_PORT || '993'),
      user: process.env.EMAIL_1_USER || '',
      password: process.env.EMAIL_1_PASSWORD || '',
      tls: process.env.EMAIL_1_TLS === 'true',
    },
  ].filter(account => account.user && account.password),
  
  interestedDetection: {
    keywords: process.env.INTERESTED_KEYWORDS ? process.env.INTERESTED_KEYWORDS.split(',') : [
      'interested',
      "i'm interested",
      'count me in',
      'yes please',
      'sign me up',
      'sounds good',
      'i would like to'
    ]
  }
};
