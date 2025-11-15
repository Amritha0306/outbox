import { Client } from '@elastic/elasticsearch';
import { config } from '../config';
import { Email, EmailSearchQuery } from '../types';

export class ElasticsearchService {
  private client: Client;
  private indexName = config.elasticsearch.indexName;

  constructor() {
    this.client = new Client({
      node: config.elasticsearch.node,
    });
  }

  async initialize(): Promise<void> {
    try {
      const indexExists = await this.client.indices.exists({
        index: this.indexName,
      });

      if (!indexExists) {
        await this.client.indices.create({
          index: this.indexName,
          body: {
            mappings: {
              properties: {
                accountId: { type: 'keyword' },
                messageId: { type: 'keyword' },
                subject: { type: 'text' },
                from: { type: 'text' },
                to: { type: 'text' },
                cc: { type: 'text' },
                date: { type: 'date' },
                body: { type: 'text' },
                bodyHtml: { type: 'text' },
                folder: { type: 'keyword' },
                category: { type: 'keyword' },
                createdAt: { type: 'date' },
              },
            },
          },
        });
        console.log(`✅ Created Elasticsearch index: ${this.indexName}`);
      } else {
        console.log(`✅ Elasticsearch index already exists: ${this.indexName}`);
      }
    } catch (error) {
      console.error('❌ Error initializing Elasticsearch:', error);
      throw error;
    }
  }

  async indexEmail(email: Email): Promise<void> {
    try {
      await this.client.index({
        index: this.indexName,
        id: email.id,
        body: email,
      });
      console.log(`📧 Indexed email: ${email.subject}`);
    } catch (error) {
      console.error('❌ Error indexing email:', error);
      throw error;
    }
  }

  async updateEmailCategory(emailId: string, category: string): Promise<void> {
    try {
      await this.client.update({
        index: this.indexName,
        id: emailId,
        body: {
          doc: {
            category,
          },
        },
      });
      console.log(`🏷️  Updated email category: ${emailId} -> ${category}`);
    } catch (error) {
      console.error('❌ Error updating email category:', error);
      throw error;
    }
  }

  async searchEmails(searchQuery: EmailSearchQuery): Promise<Email[]> {
    try {
      const must: any[] = [];

      if (searchQuery.query) {
        must.push({
          multi_match: {
            query: searchQuery.query,
            fields: ['subject^3', 'body^2', 'from'],
          },
        });
      }

      if (searchQuery.accountId) {
        must.push({ term: { accountId: searchQuery.accountId } });
      }

      if (searchQuery.folder) {
        must.push({ term: { folder: searchQuery.folder } });
      }

      if (searchQuery.category) {
        must.push({ term: { category: searchQuery.category } });
      }

      const response = await this.client.search({
        index: this.indexName,
        body: {
          query: must.length > 0 ? { bool: { must } } : { match_all: {} },
          from: searchQuery.from || 0,
          size: searchQuery.size || 50,
          sort: [{ date: { order: 'desc' } }],
        },
      });

      return response.hits.hits.map((hit: any) => hit._source as Email);
    } catch (error) {
      console.error('❌ Error searching emails:', error);
      throw error;
    }
  }

  async getEmailById(emailId: string): Promise<Email | null> {
    try {
      const response = await this.client.get({
        index: this.indexName,
        id: emailId,
      });
      return response._source as Email;
    } catch (error) {
      if ((error as any).meta?.statusCode === 404) {
        return null;
      }
      console.error('❌ Error getting email by ID:', error);
      throw error;
    }
  }

  async emailExists(messageId: string, accountId: string): Promise<boolean> {
    try {
      const response = await this.client.search({
        index: this.indexName,
        body: {
          query: {
            bool: {
              must: [
                { term: { messageId } },
                { term: { accountId } },
              ],
            },
          },
          size: 1,
        },
      });
      const total = response.hits.total as any;
      return Boolean(total && total.value > 0);
    } catch (error) {
      console.error('❌ Error checking if email exists:', error);
      return false;
    }
  }

  async clearAllEmails(): Promise<void> {
    try {
      await this.client.deleteByQuery({
        index: this.indexName,
        body: {
          query: {
            match_all: {}
          }
        },
        refresh: true
      });
      console.log('🗑️  Cleared all emails from database');
    } catch (error) {
      console.error('❌ Error clearing emails:', error);
      throw error;
    }
  }
}
