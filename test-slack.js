const { NotificationService } = require('./dist/services/notification.service');

async function testSlack() {
  try {
    console.log('🧪 Testing Slack notification...');
    
    // Create notification service instance
    const notificationService = new NotificationService();
    
    // Create a test email object
    const testEmail = {
      id: 'test-email-123',
      accountId: 'account_1',
      messageId: 'test-message-456',
      subject: 'Test Interested Lead',
      from: 'test@example.com',
      to: ['bimritha1122@gmail.com'],
      date: new Date(),
      body: 'This is a test email to verify that the lead is interested in our product. Please schedule a demo.',
      folder: 'INBOX',
      category: 'Interested',
      createdAt: new Date()
    };
    
    // Send notification
    await notificationService.sendNotifications(testEmail);
    
    console.log('✅ Slack notification test completed!');
  } catch (error) {
    console.error('❌ Error testing Slack notification:', error);
    process.exit(1);
  }
}

testSlack();