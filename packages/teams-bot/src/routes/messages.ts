import { Router } from 'express';
import type { Request, Response } from 'express';
import { CloudAdapter, ConfigurationBotFrameworkAuthentication } from 'botbuilder';
import type { ITSupportBot } from '../bot/it-support-bot.js';

export function createMessagesRouter(adapter: CloudAdapter, bot: ITSupportBot): Router {
  const router = Router();

  router.post('/api/messages', async (req: Request, res: Response) => {
    await adapter.process(req, res, async (context) => {
      await bot.run(context);
    });
  });

  return router;
}
