import { ChromaClient } from 'chromadb';
import { config } from '../config';
import { GeminiService } from './gemini.service';

export class VectorService {
  private client: ChromaClient;
  private collectionName = 'knowledge_base';
  private collection: any;
  private geminiService: GeminiService;

  constructor(geminiService: GeminiService) {
    this.client = new ChromaClient({
      path: `http://${config.chromadb.host}:${config.chromadb.port}`,
    });
    this.geminiService = geminiService;
  }

  async initialize(): Promise<void> {
    try {
      // Get or create collection
      this.collection = await this.client.getOrCreateCollection({
        name: this.collectionName,
      });

      console.log('✅ ChromaDB collection initialized');

      // Add sample knowledge base entries
      await this.seedKnowledgeBase();
    } catch (error) {
      console.error('❌ Error initializing ChromaDB:', error);
      throw error;
    }
  }

  private async seedKnowledgeBase(): Promise<void> {
    try {
      // Check if collection already has documents
      const count = await this.collection.count();
      if (count > 0) {
        console.log('📚 Knowledge base already seeded');
        return;
      }

      const knowledgeEntries = [
        {
          id: 'kb_1',
          text: 'If a lead shows interest in our product, share our calendar link: https://cal.com/yourcompany/demo',
        },
        {
          id: 'kb_2',
          text: 'Our pricing plans: Starter ($49/mo), Professional ($99/mo), Enterprise (custom pricing). All plans include 24/7 support.',
        },
        {
          id: 'kb_3',
          text: 'For technical questions about integration, direct users to our API documentation at https://docs.yourcompany.com/api',
        },
        {
          id: 'kb_4',
          text: 'Free trial available for 14 days. No credit card required. Users can upgrade anytime.',
        },
        {
          id: 'kb_5',
          text: 'Our product features: Email aggregation, AI categorization, real-time sync, advanced search, and smart reply suggestions.',
        },
        // Add the specific knowledge base entry for job interviews
        {
          id: 'kb_6',
          text: 'I am applying for a job position. If the lead is interested, share the meeting booking link: https://cal.com/example',
        }
      ];

      try {
        const embeddings = await Promise.all(
          knowledgeEntries.map(entry => this.geminiService.generateEmbedding(entry.text))
        );

        await this.collection.add({
          ids: knowledgeEntries.map(e => e.id),
          embeddings: embeddings,
          documents: knowledgeEntries.map(e => e.text),
        });

        console.log('✅ Knowledge base seeded with sample data');
      } catch (embeddingError) {
        console.log('⚠️  Gemini embedding quota exceeded, skipping knowledge base seeding');
        console.log('💡 Knowledge base RAG features will be limited until quota resets');
      }
    } catch (error) {
      console.error('❌ Error seeding knowledge base:', error);
    }
  }

  async searchRelevantContext(query: string, topK: number = 3): Promise<string> {
    try {
      const queryEmbedding = await this.geminiService.generateEmbedding(query);

      const results = await this.collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: topK,
      });

      if (results.documents && results.documents[0]) {
        return results.documents[0].join('\n\n');
      }

      return '';
    } catch (error) {
      console.error('❌ Error searching vector database:', error);
      return '';
    }
  }

  async addKnowledgeEntry(text: string): Promise<void> {
    try {
      const id = `kb_${Date.now()}`;
      // Try to generate embedding, but fall back if quota exceeded
      let embedding: number[] = [];
      try {
        embedding = await this.geminiService.generateEmbedding(text);
      } catch (embeddingError) {
        console.log('⚠️  Gemini embedding quota exceeded, using dummy embedding');
        embedding = new Array(768).fill(0);
      }

      await this.collection.add({
        ids: [id],
        embeddings: [embedding],
        documents: [text],
      });

      console.log('✅ Added new knowledge entry');
    } catch (error) {
      console.error('❌ Error adding knowledge entry:', error);
      throw error;
    }
  }
}
