/**
 * IT Support intent definitions - all recognized request types from users.
 */

export const DEVICE_ACTION_INTENTS = [
  'restart_machine',
  'lock_machine',
  'unlock_machine',
  'remote_wipe',
  'enable_device',
  'disable_device',
] as const;

export const INFORMATIONAL_INTENTS = [
  'password_reset',
  'vpn_help',
  'software_install',
  'hardware_issue',
  'network_issue',
  'account_unlock',
  'printer_issue',
  'email_issue',
  'general_it_help',
  'ticket_status',
] as const;

export type DeviceActionIntent = (typeof DEVICE_ACTION_INTENTS)[number];
export type InformationalIntent = (typeof INFORMATIONAL_INTENTS)[number];
export type SupportIntent = DeviceActionIntent | InformationalIntent;

export function isDeviceActionIntent(intent: string): intent is DeviceActionIntent {
  return DEVICE_ACTION_INTENTS.includes(intent as DeviceActionIntent);
}

export function isInformationalIntent(intent: string): intent is InformationalIntent {
  return INFORMATIONAL_INTENTS.includes(intent as InformationalIntent);
}
