import {
  DEVICE_ACTION_INTENTS,
  INFORMATIONAL_INTENTS,
  MIN_INTENT_CONFIDENCE,
  type SupportIntent,
} from '@teams-it-bot/shared';
import type { IntentClassificationResult, IntentEntity } from '@teams-it-bot/shared';

/**
 * Keyword-based intent classifier.
 *
 * In production this would call Azure Language Understanding (CLU) or
 * OpenAI function-calling. The keyword approach here keeps the server
 * self-contained and testable without external dependencies.
 */

type IntentKeywords = Record<SupportIntent, string[]>;

const INTENT_KEYWORDS: IntentKeywords = {
  // Device actions
  restart_machine: ['restart', 'reboot', 'restarting', 'reboot machine', 'restart computer', 'restart pc', 'restart laptop'],
  lock_machine: ['lock', 'lock machine', 'lock computer', 'lock device', 'lock screen', 'lock pc'],
  unlock_machine: ['unlock', 'unlock machine', 'unlock device', 'unlock computer'],
  remote_wipe: ['wipe', 'factory reset', 'erase device', 'remote wipe', 'wipe device'],
  enable_device: ['enable device', 'activate device', 'turn on device'],
  disable_device: ['disable device', 'deactivate device', 'turn off device'],
  // Informational
  password_reset: ['password', 'reset password', 'forgot password', 'change password', 'password expired', 'reset my password'],
  vpn_help: ['vpn', 'virtual private network', 'connect vpn', 'vpn not working', 'vpn issue', 'vpn connection'],
  software_install: ['install', 'software', 'application', 'app install', 'install software', 'need software', 'download software'],
  hardware_issue: ['hardware', 'keyboard', 'mouse', 'monitor', 'screen', 'broken', 'physical', 'hardware problem'],
  network_issue: ['network', 'internet', 'wifi', 'connection', 'no internet', 'network down', 'cannot connect', 'wifi issue'],
  account_unlock: ['account locked', 'locked out', 'unlock account', 'active directory', 'ad account'],
  printer_issue: ['printer', 'print', 'printing', 'printer not working', 'cannot print'],
  email_issue: ['email', 'outlook', 'mail', 'email not working', 'outlook issue', 'cannot send email'],
  general_it_help: ['help', 'support', 'it help', 'it support', 'assistance', 'problem', 'issue'],
  ticket_status: ['ticket', 'status', 'my ticket', 'ticket number', 'support ticket', 'check ticket'],
};

// Device-id patterns: UUID-like strings or "my laptop", "my pc", etc.
const DEVICE_REFERENCE_PATTERN = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|my\s+(?:laptop|computer|pc|device|machine))\b/gi;
const TICKET_PATTERN = /\b(?:ticket|case)\s*#?\s*(\d{5,10})\b/i;

export function classifyIntent(utterance: string): IntentClassificationResult {
  const lower = utterance.toLowerCase();
  const scores: Array<{ intent: SupportIntent; score: number }> = [];

  for (const [intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        // Longer keyword matches score higher (more specific)
        score = Math.max(score, 0.5 + kw.split(' ').length * 0.1);
      }
    }
    if (score > 0) {
      scores.push({ intent: intent as SupportIntent, score });
    }
  }

  scores.sort((a, b) => b.score - a.score);

  const best = scores[0] ?? { intent: 'general_it_help' as SupportIntent, score: MIN_INTENT_CONFIDENCE };
  const entities = extractEntities(utterance);

  return {
    intent: best.intent,
    confidence: Math.min(best.score, 1.0),
    entities,
    rawUtterance: utterance,
  };
}

function extractEntities(utterance: string): IntentEntity[] {
  const entities: IntentEntity[] = [];

  // Extract device references
  let match: RegExpExecArray | null;
  const deviceRe = new RegExp(DEVICE_REFERENCE_PATTERN.source, 'gi');
  while ((match = deviceRe.exec(utterance)) !== null) {
    entities.push({
      type: 'deviceId',
      value: match[0],
      startIndex: match.index,
      endIndex: match.index + match[0].length,
    });
  }

  // Extract ticket numbers
  const ticketMatch = TICKET_PATTERN.exec(utterance);
  if (ticketMatch) {
    entities.push({
      type: 'ticketId',
      value: ticketMatch[1],
      startIndex: ticketMatch.index,
      endIndex: ticketMatch.index + ticketMatch[0].length,
    });
  }

  return entities;
}
