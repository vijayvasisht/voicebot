import { ClientSecretCredential } from '@azure/identity';
import { Client } from '@microsoft/microsoft-graph-client';
import { TokenCredentialAuthenticationProvider } from '@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials/index.js';
import type {
  DeviceActionResult,
  GraphDeviceInfo,
  AzureADUser,
} from '@teams-it-bot/shared';
import {
  GRAPH_API_BASE,
  GRAPH_SCOPES,
} from '@teams-it-bot/shared';
import type { DeviceActionIntent } from '@teams-it-bot/shared';

export interface GraphClientConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
}

/** Thin wrapper around the Microsoft Graph API for Intune device management. */
export class GraphService {
  private client: Client;

  constructor(config: GraphClientConfig) {
    const credential = new ClientSecretCredential(
      config.tenantId,
      config.clientId,
      config.clientSecret,
    );
    const authProvider = new TokenCredentialAuthenticationProvider(credential, {
      scopes: [
        `https://graph.microsoft.com/${GRAPH_SCOPES.DEVICE_MANAGEMENT_READ}`,
        `https://graph.microsoft.com/${GRAPH_SCOPES.DEVICE_MANAGEMENT_WRITE}`,
        `https://graph.microsoft.com/${GRAPH_SCOPES.USER_READ_ALL}`,
      ],
    });
    this.client = Client.initWithMiddleware({ authProvider });
  }

  /** Returns all managed devices owned by a user (looked up by UPN or AAD object ID). */
  async getUserDevices(userId: string): Promise<GraphDeviceInfo[]> {
    const response = await this.client
      .api(`/users/${userId}/managedDevices`)
      .select([
        'id',
        'displayName',
        'operatingSystem',
        'operatingSystemVersion',
        'isManaged',
        'isCompliant',
        'lastSyncDateTime',
        'managedDeviceOwnerType',
      ])
      .get();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (response.value as any[]).map((d) => ({
      id: d.id,
      displayName: d.displayName,
      operatingSystem: d.operatingSystem,
      operatingSystemVersion: d.operatingSystemVersion,
      isManaged: d.isManaged,
      isCompliant: d.isCompliant,
      lastSyncDateTime: d.lastSyncDateTime,
      deviceOwnership: d.managedDeviceOwnerType === 'company' ? 'company' : 'personal',
    }));
  }

  /** Executes a remote device action via Intune. */
  async executeDeviceAction(
    deviceId: string,
    action: DeviceActionIntent,
    requestedBy: string,
  ): Promise<DeviceActionResult> {
    const actionMap: Partial<Record<DeviceActionIntent, string>> = {
      restart_machine: `${GRAPH_API_BASE}/deviceManagement/managedDevices/${deviceId}/rebootNow`,
      lock_machine: `${GRAPH_API_BASE}/deviceManagement/managedDevices/${deviceId}/remoteLock`,
      remote_wipe: `${GRAPH_API_BASE}/deviceManagement/managedDevices/${deviceId}/wipe`,
      enable_device: `${GRAPH_API_BASE}/deviceManagement/managedDevices/${deviceId}/enableLostMode`,
      disable_device: `${GRAPH_API_BASE}/deviceManagement/managedDevices/${deviceId}/disableLostMode`,
    };

    const endpoint = actionMap[action];
    if (!endpoint) {
      return {
        success: false,
        action,
        deviceId,
        message: `Action '${action}' is not mapped to a Graph API endpoint.`,
        error: 'UNMAPPED_ACTION',
      };
    }

    try {
      // Graph remote-action endpoints use POST with empty body
      await this.client.api(endpoint.replace(GRAPH_API_BASE + '/', '')).post({});
      return {
        success: true,
        action,
        deviceId,
        message: `Action '${action}' dispatched successfully for device ${deviceId} by ${requestedBy}.`,
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        success: false,
        action,
        deviceId,
        message: `Failed to execute '${action}' on device ${deviceId}: ${message}`,
        error: message,
      };
    }
  }

  /** Fetches basic AAD user info. */
  async getUser(userId: string): Promise<AzureADUser> {
    const user = await this.client
      .api(`/users/${userId}`)
      .select(['id', 'displayName', 'userPrincipalName', 'mail', 'department', 'jobTitle'])
      .get();
    return user as AzureADUser;
  }
}
