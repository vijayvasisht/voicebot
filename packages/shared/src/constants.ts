/** MCP tool names registered on the server */
export const MCP_TOOLS = {
  CLASSIFY_INTENT: 'classify_intent',
  EXECUTE_DEVICE_ACTION: 'execute_device_action',
  GET_INFORMATIONAL_RESPONSE: 'get_informational_response',
  GET_USER_DEVICES: 'get_user_devices',
  CREATE_SUPPORT_TICKET: 'create_support_ticket',
  GET_TICKET_STATUS: 'get_ticket_status',
  LOG_CALL_EVENT: 'log_call_event',
  GET_DASHBOARD_METRICS: 'get_dashboard_metrics',
} as const;

/** Microsoft Graph API base URL */
export const GRAPH_API_BASE = 'https://graph.microsoft.com/v1.0';

/** Required Graph API scopes for device management */
export const GRAPH_SCOPES = {
  DEVICE_MANAGEMENT_READ: 'DeviceManagementManagedDevices.Read.All',
  DEVICE_MANAGEMENT_WRITE: 'DeviceManagementManagedDevices.PrivilegedOperations.All',
  USER_READ: 'User.Read',
  USER_READ_ALL: 'User.Read.All',
} as const;

/** Azure Cognitive Services Speech region */
export const SPEECH_DEFAULT_VOICE = 'en-US-JennyNeural';
export const SPEECH_DEFAULT_LANGUAGE = 'en-US';

/** Confidence threshold below which intents are escalated to human agents */
export const MIN_INTENT_CONFIDENCE = 0.65;

/** Maximum call duration in seconds before auto-escalation */
export const MAX_CALL_DURATION_SECONDS = 600;

/** Default dashboard refresh interval (ms) */
export const DASHBOARD_REFRESH_INTERVAL_MS = 30_000;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
} as const;
