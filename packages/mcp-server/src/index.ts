import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { MCP_TOOLS } from '@teams-it-bot/shared';
import { GraphService } from './services/graph-client.js';
import {
  classifyIntentSchema,
  handleClassifyIntent,
} from './tools/classify-intent.js';
import {
  deviceActionSchema,
  handleDeviceAction,
} from './tools/device-action.js';
import {
  informationalSchema,
  handleInformational,
} from './tools/informational.js';
import {
  logCallEventSchema,
  handleLogCallEvent,
  getDashboardMetricsSchema,
  handleGetDashboardMetrics,
} from './tools/analytics.js';

// ─── Configuration ────────────────────────────────────────────────────────────

const config = {
  tenantId: process.env.AZURE_TENANT_ID ?? '',
  clientId: process.env.AZURE_CLIENT_ID ?? '',
  clientSecret: process.env.AZURE_CLIENT_SECRET ?? '',
};

if (!config.tenantId || !config.clientId || !config.clientSecret) {
  console.warn(
    '[MCP Server] Warning: Azure credentials not fully configured. ' +
      'Device action tools will fail. Set AZURE_TENANT_ID, AZURE_CLIENT_ID, AZURE_CLIENT_SECRET.',
  );
}

// ─── Services ─────────────────────────────────────────────────────────────────

const graphService = new GraphService(config);

// ─── MCP Server ───────────────────────────────────────────────────────────────

const server = new McpServer({
  name: 'teams-it-support-mcp',
  version: '1.0.0',
});

// Tool: classify_intent
server.tool(
  MCP_TOOLS.CLASSIFY_INTENT,
  'Classify a user utterance into an IT support intent and extract entities.',
  classifyIntentSchema.shape,
  async (args) => handleClassifyIntent(args),
);

// Tool: execute_device_action
server.tool(
  MCP_TOOLS.EXECUTE_DEVICE_ACTION,
  'Execute a remote device management action via Microsoft Graph / Intune (restart, lock, wipe, etc.).',
  deviceActionSchema.shape,
  async (args) => handleDeviceAction(args, graphService),
);

// Tool: get_informational_response
server.tool(
  MCP_TOOLS.GET_INFORMATIONAL_RESPONSE,
  'Return a step-by-step knowledge-base response for an IT support informational query.',
  informationalSchema.shape,
  async (args) => handleInformational(args),
);

// Tool: get_user_devices
server.tool(
  MCP_TOOLS.GET_USER_DEVICES,
  'List all Intune-managed devices belonging to a user.',
  {
    userId: {
      type: 'string' as const,
      description: 'AAD object ID or UPN of the user',
    },
  },
  async ({ userId }) => {
    try {
      const devices = await graphService.getUserDevices(userId);
      return { content: [{ type: 'json' as const, json: devices }] };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [{ type: 'text' as const, text: `Failed to fetch devices: ${message}` }],
        isError: true,
      };
    }
  },
);

// Tool: log_call_event
server.tool(
  MCP_TOOLS.LOG_CALL_EVENT,
  'Log a Teams call session event for analytics and dashboard reporting.',
  logCallEventSchema.shape,
  async (args) => handleLogCallEvent(args),
);

// Tool: get_dashboard_metrics
server.tool(
  MCP_TOOLS.GET_DASHBOARD_METRICS,
  'Retrieve aggregated IT support dashboard metrics (call volume, top queries, handling time, success rate).',
  getDashboardMetricsSchema.shape,
  async (args) => handleGetDashboardMetrics(args),
);

// ─── Start ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[MCP Server] teams-it-support-mcp running on stdio');
}

main().catch((err) => {
  console.error('[MCP Server] Fatal error:', err);
  process.exit(1);
});
