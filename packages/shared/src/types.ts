import type { SupportIntent, DeviceActionIntent, InformationalIntent } from './intents.js';

// ─── MCP Tool Types ──────────────────────────────────────────────────────────

export interface IntentClassificationRequest {
  utterance: string;
  userId: string;
  sessionId: string;
  conversationId: string;
}

export interface IntentClassificationResult {
  intent: SupportIntent;
  confidence: number;
  entities: IntentEntity[];
  rawUtterance: string;
}

export interface IntentEntity {
  type: 'deviceId' | 'userId' | 'ticketId' | 'softwareName' | 'date' | 'other';
  value: string;
  startIndex: number;
  endIndex: number;
}

// ─── Device Action Types ─────────────────────────────────────────────────────

export interface DeviceActionRequest {
  intent: DeviceActionIntent;
  deviceId: string;
  userId: string;
  requestedBy: string;
  sessionId: string;
  justification?: string;
}

export interface DeviceActionResult {
  success: boolean;
  action: DeviceActionIntent;
  deviceId: string;
  message: string;
  graphApiOperationId?: string;
  error?: string;
}

export interface GraphDeviceInfo {
  id: string;
  displayName: string;
  operatingSystem: string;
  operatingSystemVersion: string;
  isManaged: boolean;
  isCompliant: boolean;
  lastSyncDateTime: string;
  deviceOwnership: 'company' | 'personal';
}

// ─── Informational Response Types ────────────────────────────────────────────

export interface InformationalRequest {
  intent: InformationalIntent;
  userId: string;
  sessionId: string;
  entities: IntentEntity[];
  additionalContext?: string;
}

export interface InformationalResponse {
  intent: InformationalIntent;
  message: string;
  steps?: string[];
  relatedLinks?: Array<{ title: string; url: string }>;
  escalationRequired: boolean;
  ticketCreated?: boolean;
  ticketId?: string;
}

// ─── Voice / Speech Types ────────────────────────────────────────────────────

export interface SpeechToTextResult {
  text: string;
  confidence: number;
  duration: number;
  language: string;
}

export interface TextToSpeechRequest {
  text: string;
  voice?: string;
  language?: string;
  outputFormat?: string;
}

// ─── Bot Session Types ───────────────────────────────────────────────────────

export type CallStatus = 'ringing' | 'active' | 'on_hold' | 'completed' | 'failed';

export interface CallSession {
  sessionId: string;
  userId: string;
  userDisplayName: string;
  conversationId: string;
  startTime: Date;
  endTime?: Date;
  status: CallStatus;
  intentsHandled: Array<{
    intent: SupportIntent;
    timestamp: Date;
    resolved: boolean;
  }>;
  escalated: boolean;
  escalationReason?: string;
}

// ─── Dashboard / Analytics Types ─────────────────────────────────────────────

export interface CallVolumeDataPoint {
  timestamp: string;  // ISO date string
  count: number;
  period: 'hour' | 'day' | 'week';
}

export interface TopQuery {
  intent: SupportIntent;
  count: number;
  successRate: number;
  avgHandlingTimeSeconds: number;
}

export interface DashboardMetrics {
  callVolume: CallVolumeDataPoint[];
  topQueries: TopQuery[];
  averageHandlingTimeSeconds: number;
  successRate: number;
  totalCalls: number;
  activeCalls: number;
  escalationRate: number;
  periodStart: string;
  periodEnd: string;
}

// ─── MCP Protocol Types ──────────────────────────────────────────────────────

export interface MCPToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface MCPToolResult {
  content: Array<{
    type: 'text' | 'json';
    text?: string;
    json?: unknown;
  }>;
  isError?: boolean;
}

// ─── Azure AD / Auth Types ───────────────────────────────────────────────────

export interface AzureADUser {
  id: string;
  displayName: string;
  userPrincipalName: string;
  mail: string;
  department?: string;
  jobTitle?: string;
}

export interface AuthToken {
  accessToken: string;
  expiresOn: Date;
  scopes: string[];
}

// ─── Error Types ─────────────────────────────────────────────────────────────

export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'DEVICE_NOT_FOUND'
  | 'ACTION_FORBIDDEN'
  | 'GRAPH_API_ERROR'
  | 'INTENT_UNKNOWN'
  | 'SESSION_EXPIRED'
  | 'SPEECH_ERROR'
  | 'INTERNAL_ERROR';

export interface AppError {
  code: ErrorCode;
  message: string;
  details?: unknown;
  retryable: boolean;
}
