import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { MCP_TOOLS } from '@teams-it-bot/shared';
import type {
  IntentClassificationResult,
  DeviceActionResult,
  InformationalResponse,
  DashboardMetrics,
  GraphDeviceInfo,
  CallSession,
} from '@teams-it-bot/shared';

/**
 * Thin typed wrapper around the MCP SDK client.
 * The bot process spawns the MCP server as a subprocess via stdio transport.
 */
export class MCPClient {
  private client: Client;
  private transport: StdioClientTransport;

  constructor(serverCommand: string, serverArgs: string[] = []) {
    this.transport = new StdioClientTransport({
      command: serverCommand,
      args: serverArgs,
      env: {
        AZURE_TENANT_ID: process.env.AZURE_TENANT_ID ?? '',
        AZURE_CLIENT_ID: process.env.AZURE_CLIENT_ID ?? '',
        AZURE_CLIENT_SECRET: process.env.AZURE_CLIENT_SECRET ?? '',
      },
    });
    this.client = new Client({ name: 'teams-it-bot', version: '1.0.0' });
  }

  async connect(): Promise<void> {
    await this.client.connect(this.transport);
  }

  async disconnect(): Promise<void> {
    await this.client.close();
  }

  async classifyIntent(
    utterance: string,
    userId: string,
    sessionId: string,
    conversationId: string,
  ): Promise<IntentClassificationResult> {
    const result = await this.client.callTool({
      name: MCP_TOOLS.CLASSIFY_INTENT,
      arguments: { utterance, userId, sessionId, conversationId },
    });
    return this.extractJson<IntentClassificationResult>(result);
  }

  async executeDeviceAction(
    intent: string,
    deviceId: string,
    userId: string,
    requestedBy: string,
    sessionId: string,
    justification?: string,
  ): Promise<DeviceActionResult> {
    const result = await this.client.callTool({
      name: MCP_TOOLS.EXECUTE_DEVICE_ACTION,
      arguments: { intent, deviceId, userId, requestedBy, sessionId, justification },
    });
    return this.extractJson<DeviceActionResult>(result);
  }

  async getInformationalResponse(
    intent: string,
    userId: string,
    sessionId: string,
    entities: Array<{ type: string; value: string; startIndex: number; endIndex: number }>,
  ): Promise<InformationalResponse> {
    const result = await this.client.callTool({
      name: MCP_TOOLS.GET_INFORMATIONAL_RESPONSE,
      arguments: { intent, userId, sessionId, entities },
    });
    return this.extractJson<InformationalResponse>(result);
  }

  async getUserDevices(userId: string): Promise<GraphDeviceInfo[]> {
    const result = await this.client.callTool({
      name: MCP_TOOLS.GET_USER_DEVICES,
      arguments: { userId },
    });
    return this.extractJson<GraphDeviceInfo[]>(result);
  }

  async logCallEvent(session: CallSession): Promise<void> {
    await this.client.callTool({
      name: MCP_TOOLS.LOG_CALL_EVENT,
      arguments: {
        ...session,
        startTime: session.startTime.toISOString(),
        endTime: session.endTime?.toISOString(),
        intentsHandled: session.intentsHandled.map((h) => ({
          ...h,
          timestamp: h.timestamp.toISOString(),
        })),
      },
    });
  }

  async getDashboardMetrics(periodHours = 24): Promise<DashboardMetrics> {
    const result = await this.client.callTool({
      name: MCP_TOOLS.GET_DASHBOARD_METRICS,
      arguments: { periodHours },
    });
    return this.extractJson<DashboardMetrics>(result);
  }

  private extractJson<T>(result: { content: Array<{ type: string; text?: string; json?: unknown }> }): T {
    const content = result.content[0];
    if (!content) throw new Error('Empty MCP tool result');
    if (content.type === 'json' && content.json !== undefined) {
      return content.json as T;
    }
    if (content.type === 'text' && content.text) {
      return JSON.parse(content.text) as T;
    }
    throw new Error(`Unexpected MCP content type: ${content.type}`);
  }
}
