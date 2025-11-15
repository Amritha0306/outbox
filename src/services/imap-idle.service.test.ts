import { ImapIdleService } from './imap-idle.service';
import { EmailAccount } from '../types';

// Mock the IMAP and mailparser modules
jest.mock('imap');
jest.mock('mailparser', () => ({
  simpleParser: jest.fn().mockResolvedValue({
    messageId: 'test-message-id',
    subject: 'Interested in your service',
    from: { text: 'user@example.com' },
    to: { value: [{ address: 'test@test.com' }] },
    text: 'I am interested in learning more',
    date: new Date(),
  })
}));

// Mock services
const mockElasticsearchService = {
  emailExists: jest.fn().mockResolvedValue(false),
  indexEmail: jest.fn().mockResolvedValue(undefined),
};

const mockGeminiService = {
  categorizeEmail: jest.fn().mockResolvedValue('Uncategorized'),
};

const mockNotificationService = {
  sendNotifications: jest.fn().mockResolvedValue(undefined),
};

const mockInterestedDetectorService = {
  isInterestedEmail: jest.fn().mockReturnValue(true),
  getMatchedKeyword: jest.fn().mockReturnValue('interested'),
};

describe('ImapIdleService', () => {
  let imapIdleService: ImapIdleService;
  let ImapMock: jest.Mock;

  beforeEach(() => {
    // Reset mocks
    jest.resetModules();
    ImapMock = require('imap');
    
    imapIdleService = new ImapIdleService(
      mockElasticsearchService as any,
      mockGeminiService as any,
      mockNotificationService as any,
      mockInterestedDetectorService as any
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('connectAccount', () => {
    it('should initialize connection with account credentials', async () => {
      const account: EmailAccount = {
        id: 'test_account',
        host: 'imap.test.com',
        port: 993,
        user: 'test@test.com',
        password: 'password',
        tls: true,
      };

      // Setup mock IMAP instance
      const mockImapInstance = {
        once: jest.fn((event, callback) => {
          if (event === 'ready') {
            // Simulate async ready event
            setTimeout(() => callback(), 10);
          }
        }),
        on: jest.fn(),
        connect: jest.fn(),
        end: jest.fn(),
      };

      ImapMock.mockImplementation(() => mockImapInstance);

      // Test the connection
      const connectPromise = imapIdleService.connectAccount(account);
      
      // Wait for the ready event to be triggered
      await new Promise(resolve => setTimeout(resolve, 20));
      
      expect(mockImapInstance.connect).toHaveBeenCalled();
      
      // Wait for the connection to complete
      await expect(connectPromise).resolves.toBeUndefined();
    });
  });

  describe('processMessage', () => {
    it('should process interested emails and send notifications', async () => {
      // Mock interested email detection
      mockInterestedDetectorService.isInterestedEmail.mockReturnValue(true);
      mockInterestedDetectorService.getMatchedKeyword.mockReturnValue('interested');
      
      // Create a mock message object
      const mockStream = {};
      const mockMsg = {
        on: jest.fn((event, callback) => {
          if (event === 'body') {
            setTimeout(() => callback(mockStream), 10);
          }
        }),
      };

      const account: EmailAccount = {
        id: 'test_account',
        host: 'imap.test.com',
        port: 993,
        user: 'test@test.com',
        password: 'password',
        tls: true,
      };

      // Call the private method via reflection
      const processMessage = (imapIdleService as any).processMessage.bind(imapIdleService);
      
      // Process the message
      processMessage(mockMsg, account, 'INBOX');
      
      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));

      // Verify the email was processed as interested
      expect(mockInterestedDetectorService.isInterestedEmail).toHaveBeenCalled();
      expect(mockNotificationService.sendNotifications).toHaveBeenCalled();
      expect(mockElasticsearchService.indexEmail).toHaveBeenCalled();
    });
  });
});