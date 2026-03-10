import express from 'express';
import path from 'path';
import {
  CloudAdapter,
  ConfigurationBotFrameworkAuthentication,
  MemoryStorage,
  ConversationState,
  UserState,
} from 'botbuilder';
import { MCPClient } from './services/mcp-client.js';
import { SpeechService } from './services/speech-service.js';
import { ITSupportBot } from './bot/it-support-bot.js';
import { createMessagesRouter } from './routes/messages.js';
import { createHealthRouter } from './routes/health.js';
import { createMetricsRouter } from './routes/metrics.js';

// ─── Configuration ────────────────────────────────────────────────────────────

const PORT = parseInt(process.env.PORT ?? '3978', 10);
const MCP_SERVER_PATH = process.env.MCP_SERVER_PATH ?? path.resolve(__dirname, '../../mcp-server/dist/index.js');

const botConfig = {
  MicrosoftAppId: process.env.MICROSOFT_APP_ID ?? '',
  MicrosoftAppPassword: process.env.MICROSOFT_APP_PASSWORD ?? '',
  MicrosoftAppTenantId: process.env.AZURE_TENANT_ID ?? '',
  MicrosoftAppType: 'SingleTenant',
};

const speechConfig = {
  subscriptionKey: process.env.AZURE_SPEECH_KEY ?? '',
  region: process.env.AZURE_SPEECH_REGION ?? 'eastus',
};

// ─── Bot Framework Adapter ────────────────────────────────────────────────────

const botAuth = new ConfigurationBotFrameworkAuthentication(botConfig);
const adapter = new CloudAdapter(botAuth);

adapter.onTurnError = async (context, error) => {
  console.error('[Bot] Unhandled turn error:', error);
  await context.sendTraceActivity(
    'OnTurnError',
    `${error}`,
    'https://www.botframework.com/schemas/error',
    'TurnError',
  );
  await context.sendActivity('An error occurred. Please try again or contact the IT help desk.');
};

// ─── Services ─────────────────────────────────────────────────────────────────

const storage = new MemoryStorage(); // swap for Azure Blob/CosmosDB in production
const conversationState = new ConversationState(storage);
const userState = new UserState(storage);

const mcpClient = new MCPClient('node', [MCP_SERVER_PATH]);
const speechService = new SpeechService(speechConfig);

// ─── Bot ──────────────────────────────────────────────────────────────────────

const bot = new ITSupportBot(mcpClient, speechService, conversationState, userState);

// ─── Express App ──────────────────────────────────────────────────────────────

const app = express();
app.use(express.json());

app.use(createHealthRouter());
app.use(createMessagesRouter(adapter, bot));
app.use(createMetricsRouter(mcpClient));

// ─── Start ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  await mcpClient.connect();
  console.log('[Bot] MCP client connected to teams-it-support-mcp server');

  app.listen(PORT, () => {
    console.log(`[Bot] Teams IT Support Bot listening on port ${PORT}`);
    console.log(`[Bot] Bot endpoint: http://localhost:${PORT}/api/messages`);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('[Bot] SIGTERM received, shutting down…');
    await mcpClient.disconnect();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('[Bot] Fatal startup error:', err);
  process.exit(1);
});
