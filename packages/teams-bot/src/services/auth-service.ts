import { OnBehalfOfCredential } from '@azure/identity';
import type { AzureADUser, AuthToken } from '@teams-it-bot/shared';

export interface AuthServiceConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
}

/**
 * Handles Azure AD OAuth flows for the Teams bot.
 * Uses On-Behalf-Of flow to exchange a user token for Graph API access.
 */
export class AuthService {
  constructor(private readonly config: AuthServiceConfig) {}

  /**
   * Exchange the user's SSO token from Teams for a Graph API token
   * using the OBO flow.
   */
  async exchangeTokenForGraph(userToken: string): Promise<AuthToken> {
    const credential = new OnBehalfOfCredential({
      tenantId: this.config.tenantId,
      clientId: this.config.clientId,
      clientSecret: this.config.clientSecret,
      userAssertionToken: userToken,
    });

    const scopes = [
      'https://graph.microsoft.com/User.Read',
      'https://graph.microsoft.com/DeviceManagementManagedDevices.Read.All',
    ];

    const tokenResponse = await credential.getToken(scopes);
    if (!tokenResponse) {
      throw new Error('Failed to obtain Graph API token via OBO flow');
    }

    return {
      accessToken: tokenResponse.token,
      expiresOn: tokenResponse.expiresOnTimestamp
        ? new Date(tokenResponse.expiresOnTimestamp)
        : new Date(Date.now() + 3600 * 1000),
      scopes,
    };
  }

  /**
   * Parse minimal user info from a decoded JWT.
   * Production code should verify the signature against Azure's JWKS endpoint.
   */
  parseUserFromToken(token: string): Pick<AzureADUser, 'id' | 'userPrincipalName' | 'displayName'> {
    const payload = token.split('.')[1];
    if (!payload) throw new Error('Invalid token format');
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return {
      id: decoded.oid ?? decoded.sub,
      userPrincipalName: decoded.upn ?? decoded.preferred_username ?? '',
      displayName: decoded.name ?? '',
    };
  }
}
