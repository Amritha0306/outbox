# Testing Guide

This document explains how to test the IMAP IDLE implementation and verify that all features work correctly.

## Prerequisites

1. All services running (Elasticsearch, ChromaDB)
2. Properly configured `.env` file with valid credentials
3. Jest testing framework installed

## Running Tests

### Unit Tests

```bash
# Run all unit tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Manual Testing

1. **Verify IMAP IDLE is enabled:**
   - Check that `ENABLE_IMAP_IDLE=true` in your `.env` file
   - Start the application and verify IDLE mode is mentioned in logs

2. **Test Interested Email Detection:**
   - Send an email to your test account with content containing "interested" or other keywords
   - Verify the email is categorized as "Interested"
   - Check that Slack notification is sent (if configured)
   - Check that webhook is triggered (if configured)

3. **Test Fallback to Polling:**
   - Set `ENABLE_IMAP_IDLE=false` in your `.env` file
   - Restart the application
   - Verify polling mode is used instead of IDLE

## Testing with webhook.site

1. Go to https://webhook.site
2. Copy your unique URL
3. Set `WEBHOOK_URL` in your `.env` file to this URL
4. Send a test email that matches interested keywords
5. Check webhook.site for the incoming webhook with proper payload

## Testing Slack Notifications

1. Create a Slack webhook URL
2. Set `SLACK_WEBHOOK_URL` in your `.env` file
3. Send a test email that matches interested keywords
4. Check your Slack channel for the notification

## Test Payload Format

The webhook payload should include:
```json
{
  "id": "email-id",
  "from": "sender@example.com",
  "to": ["recipient@example.com"],
  "subject": "Email subject",
  "body": "Email body preview...",
  "date": "2024-01-01T00:00:00.000Z",
  "classification": "interested",
  "event_id": "unique-event-id"
}
```

## Troubleshooting

### Common Issues

1. **IMAP Connection Failures:**
   - Verify credentials in `.env` file
   - Check firewall settings
   - Ensure IMAP is enabled on your email provider

2. **Webhook Not Triggering:**
   - Verify `WEBHOOK_URL` is set correctly
   - Check network connectivity
   - Look for error messages in logs

3. **Slack Notifications Not Working:**
   - Verify `SLACK_WEBHOOK_URL` is set correctly
   - Check Slack webhook configuration

4. **Tests Failing:**
   - Ensure all dependencies are installed
   - Check that Jest is properly configured
   - Verify mock implementations are correct

### Log Verification

Look for these log messages to verify functionality:

```
✅ Connected to IMAP account: user@example.com
👀 Starting IDLE mode for user@example.com
✅ IDLE mode started for user@example.com
📬 New mail event for user@example.com: 1 new message(s)
🎯 Interested keyword detected: "interested"
✅ Processed email: Test Subject [Interested]
✅ Slack notification sent
✅ External webhook triggered with event_id: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
```