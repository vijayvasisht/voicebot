# Teams IT Support Voice Bot

A Microsoft Teams voice bot for IT support, built as a Node.js/TypeScript monorepo.

## Architecture

```
packages/
├── shared/        # Shared TypeScript types, intents, and constants
├── mcp-server/    # MCP server – intent routing, Graph API device actions, analytics
├── teams-bot/     # Bot Framework bot with Azure AD auth and Azure Speech
└── dashboard/     # React + Recharts analytics dashboard
```

### Request Flow

```
Teams Voice Call
      │
      ▼
Azure Cognitive Services (Speech-to-Text)
      │  utterance text
      ▼
Teams Bot (botbuilder)
      │  MCP tool call: classify_intent
      ▼
MCP Server ──── Device action intent? ───► Microsoft Graph API (Intune)
      │                                        restart / lock / wipe
      │
      └─── Informational intent? ──────────► Knowledge-base response
                                                password reset / VPN / etc.
      │
      ▼
Azure Cognitive Services (Text-to-Speech)
      │  audio response
      ▼
Teams Voice Call (response played back)
```

## Packages

### `@teams-it-bot/shared`
- `SupportIntent` union type covering 16 IT intents
- `DeviceActionIntent` / `InformationalIntent` discriminated unions
- Shared request/response types for every service boundary
- Constants: MCP tool names, Graph scopes, thresholds

### `@teams-it-bot/mcp-server`
MCP tools exposed:

| Tool | Description |
|------|-------------|
| `classify_intent` | Keyword-based intent + entity extraction (swap for Azure CLU in prod) |
| `execute_device_action` | Calls Graph API / Intune: restart, lock, wipe, enable, disable |
| `get_informational_response` | Returns step-by-step KB article for info intents |
| `get_user_devices` | Lists a user's Intune managed devices |
| `log_call_event` | Records a call session to the analytics store |
| `get_dashboard_metrics` | Returns aggregated metrics for the dashboard |

### `@teams-it-bot/teams-bot`
- **Bot Framework** `ActivityHandler` with voice + text support
- **Azure Speech SDK** for bidirectional speech I/O
- **Azure AD OBO flow** to exchange Teams SSO token for Graph API access
- **Adaptive Cards** for device-action confirmations and KB responses
- REST endpoints: `POST /api/messages`, `GET /health`, `GET /api/metrics`

### `@teams-it-bot/dashboard`
React SPA with:
- **Stat cards**: Total calls, success rate, avg handling time, escalation rate
- **Call Volume Area Chart**: Hourly buckets (Recharts)
- **Top Queries Table**: Intent name, count, success rate, avg handling time
- Auto-refreshes every 30 seconds; period selector (1h / 6h / 24h / 7d)

## Setup

### Prerequisites
- Node.js ≥ 18
- Azure subscription with:
  - App Registration (Bot channel app)
  - Microsoft Intune (for device management)
  - Azure Cognitive Services (Speech)

### Install & Build

```bash
npm install
npm run build
```

### Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `AZURE_TENANT_ID` | Azure AD tenant ID |
| `AZURE_CLIENT_ID` | App registration client ID |
| `AZURE_CLIENT_SECRET` | App registration client secret |
| `MICROSOFT_APP_ID` | Bot Framework app ID |
| `MICROSOFT_APP_PASSWORD` | Bot Framework app password |
| `AZURE_SPEECH_KEY` | Cognitive Services Speech subscription key |
| `AZURE_SPEECH_REGION` | Speech resource region (e.g. `eastus`) |

### Run (development)

```bash
# Terminal 1 – MCP server
cd packages/mcp-server && npm run dev

# Terminal 2 – Teams bot
cd packages/teams-bot && npm run dev

# Terminal 3 – Dashboard
cd packages/dashboard && npm run dev
```

Or from the root with all three in parallel:

```bash
npm run dev
```

Dashboard will be available at `http://localhost:5173`.

## Required Azure AD Permissions

The app registration needs these Microsoft Graph application permissions:

- `DeviceManagementManagedDevices.Read.All`
- `DeviceManagementManagedDevices.PrivilegedOperations.All`
- `User.Read.All`

## Teams App Manifest

Register the bot in Azure Bot Service and configure:
- **Messaging endpoint**: `https://<your-domain>/api/messages`
- **Calling endpoint**: `https://<your-domain>/api/calls` (for voice)
- Enable the **Calling** channel with media hosted externally
