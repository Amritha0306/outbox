import { Router, Request, Response } from 'express';
import { VectorService } from '../services/vector.service';

export function createKnowledgeRoutes(vectorService: VectorService): Router {
  const router = Router();

  // Add knowledge entry
  router.post('/add', async (req: Request, res: Response) => {
    try {
      const { text } = req.body;

      if (!text) {
        return res.status(400).json({
          success: false,
          error: 'Text is required',
        });
      }

      await vectorService.addKnowledgeEntry(text);

      res.json({
        success: true,
        message: 'Knowledge entry added',
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  // Search knowledge base
  router.post('/search', async (req: Request, res: Response) => {
    try {
      const { query, topK } = req.body;

      if (!query) {
        return res.status(400).json({
          success: false,
          error: 'Query is required',
        });
      }

      const results = await vectorService.searchRelevantContext(query, topK || 3);

      res.json({
        success: true,
        results,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  });

  return router;
}
