// Mock mailparser for testing
export const simpleParser = jest.fn().mockImplementation(() => {
  return Promise.resolve({
    messageId: 'test-message-id',
    subject: 'Test Subject',
    from: { text: 'sender@example.com' },
    to: { value: [{ address: 'recipient@example.com' }] },
    text: 'Test email body content',
    html: '<p>Test email body content</p>',
    date: new Date(),
    attachments: [],
  });
});