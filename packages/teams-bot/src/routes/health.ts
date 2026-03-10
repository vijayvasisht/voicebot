import { Router } from 'express';
import type { Request, Response } from 'express';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'teams-it-support-bot', timestamp: new Date().toISOString() });
  });

  return router;
}
