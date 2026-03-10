import { Router } from 'express';
import type { Request, Response } from 'express';
import type { MCPClient } from '../services/mcp-client.js';

export function createMetricsRouter(mcpClient: MCPClient): Router {
  const router = Router();

  router.get('/api/metrics', async (req: Request, res: Response) => {
    const periodHours = parseInt((req.query['periodHours'] as string) ?? '24', 10);
    try {
      const metrics = await mcpClient.getDashboardMetrics(
        isNaN(periodHours) ? 24 : Math.min(Math.max(periodHours, 1), 168),
      );
      res.json(metrics);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
