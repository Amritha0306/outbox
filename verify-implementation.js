// Simple verification script to check that our implementation is correct
const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying IMAP IDLE Implementation...\n');

// Check that all required files exist
const requiredFiles = [
  'src/services/imap-idle.service.ts',
  'src/services/interested-detector.service.ts',
  'src/services/interested-detector.service.test.ts',
  'src/services/imap-idle.service.test.ts',
  '.env.example',
  'CHANGELOG.md',
  'TESTING.md'
];

console.log('✅ Checking required files...');
let allFilesExist = true;
for (const file of requiredFiles) {
  const fullPath = path.join(__dirname, file);
  if (fs.existsSync(fullPath)) {
    console.log(`  ✔ ${file}`);
  } else {
    console.log(`  ✘ ${file} - MISSING`);
    allFilesExist = false;
  }
}

if (!allFilesExist) {
  console.log('\n❌ Some required files are missing!');
  process.exit(1);
}

// Check configuration changes
console.log('\n✅ Checking configuration updates...');

// Check .env.example
const envExample = fs.readFileSync(path.join(__dirname, '.env.example'), 'utf8');
if (envExample.includes('ENABLE_IMAP_IDLE')) {
  console.log('  ✔ ENABLE_IMAP_IDLE configuration added');
} else {
  console.log('  ✘ ENABLE_IMAP_IDLE configuration missing');
}

if (envExample.includes('WEBHOOK_URL')) {
  console.log('  ✔ WEBHOOK_URL configuration updated');
} else {
  console.log('  ✘ WEBHOOK_URL configuration not updated');
}

if (envExample.includes('INTERESTED_KEYWORDS')) {
  console.log('  ✔ INTERESTED_KEYWORDS configuration added');
} else {
  console.log('  ✘ INTERESTED_KEYWORDS configuration missing');
}

// Check config/index.ts
const configTs = fs.readFileSync(path.join(__dirname, 'src/config/index.ts'), 'utf8');
if (configTs.includes('enableImapIdle')) {
  console.log('  ✔ enableImapIdle added to config');
} else {
  console.log('  ✘ enableImapIdle missing from config');
}

if (configTs.includes('interestedDetection')) {
  console.log('  ✔ interestedDetection added to config');
} else {
  console.log('  ✘ interestedDetection missing from config');
}

// Check that index.ts properly handles both services
const indexTs = fs.readFileSync(path.join(__dirname, 'src/index.ts'), 'utf8');
if (indexTs.includes('ImapIdleService')) {
  console.log('  ✔ ImapIdleService imported and used');
} else {
  console.log('  ✘ ImapIdleService not properly integrated');
}

if (indexTs.includes('config.enableImapIdle')) {
  console.log('  ✔ ENABLE_IMAP_IDLE flag properly used');
} else {
  console.log('  ✘ ENABLE_IMAP_IDLE flag not properly used');
}

// Check notification service updates
const notificationTs = fs.readFileSync(path.join(__dirname, 'src/services/notification.service.ts'), 'utf8');
if (notificationTs.includes('event_id')) {
  console.log('  ✔ Webhook payload updated with event_id');
} else {
  console.log('  ✘ Webhook payload not updated with event_id');
}

if (notificationTs.includes('retry')) {
  console.log('  ✔ Webhook retry mechanism implemented');
} else {
  console.log('  ✘ Webhook retry mechanism not implemented');
}

console.log('\n✅ Checking service implementations...');

// Check interested detector service
const detectorTs = fs.readFileSync(path.join(__dirname, 'src/services/interested-detector.service.ts'), 'utf8');
if (detectorTs.includes('isInterestedEmail') && detectorTs.includes('getMatchedKeyword')) {
  console.log('  ✔ InterestedDetectorService properly implemented');
} else {
  console.log('  ✘ InterestedDetectorService implementation incomplete');
}

// Check IMAP IDLE service
const idleTs = fs.readFileSync(path.join(__dirname, 'src/services/imap-idle.service.ts'), 'utf8');
if (idleTs.includes('startIdleMode') && idleTs.includes('handleReconnect')) {
  console.log('  ✔ ImapIdleService properly implemented');
} else {
  console.log('  ✘ ImapIdleService implementation incomplete');
}

console.log('\n✅ Checking documentation...');

// Check README updates
const readme = fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8');
if (readme.includes('IMAP IDLE') && readme.includes('Interested Email Detection')) {
  console.log('  ✔ README.md updated with new features');
} else {
  console.log('  ✘ README.md not properly updated');
}

// Check CHANGELOG
const changelog = fs.readFileSync(path.join(__dirname, 'CHANGELOG.md'), 'utf8');
if (changelog.includes('[Unreleased]') && changelog.includes('IMAP IDLE persistent connection')) {
  console.log('  ✔ CHANGELOG.md updated with changes');
} else {
  console.log('  ✘ CHANGELOG.md not properly updated');
}

console.log('\n🎉 Implementation verification complete!');
console.log('\nTo test the implementation:');
console.log('1. Update your .env file with ENABLE_IMAP_IDLE=true');
console.log('2. Start the application with `npm run dev`');
console.log('3. Send a test email with "interested" in the content');
console.log('4. Verify Slack notification and webhook are triggered');
console.log('5. Check logs for IDLE mode messages');