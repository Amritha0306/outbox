const { ElasticsearchService } = require('./dist/services/elasticsearch.service');

async function clearEmails() {
  try {
    console.log('🗑️  Clearing all emails from database...');
    
    // Create Elasticsearch service instance
    const elasticsearchService = new ElasticsearchService();
    
    // Clear all emails
    await elasticsearchService.clearAllEmails();
    
    console.log('✅ All emails cleared successfully!');
  } catch (error) {
    console.error('❌ Error clearing emails:', error);
    process.exit(1);
  }
}

clearEmails();