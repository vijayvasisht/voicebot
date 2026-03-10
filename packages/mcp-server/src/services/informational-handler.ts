import type { InformationalIntent, InformationalResponse, IntentEntity } from '@teams-it-bot/shared';

type KBEntry = Omit<InformationalResponse, 'intent'>;

const KNOWLEDGE_BASE: Record<InformationalIntent, KBEntry> = {
  password_reset: {
    message: 'I can help you reset your password. You have two self-service options.',
    steps: [
      'Go to https://aka.ms/sspr in any browser',
      'Enter your corporate email and the CAPTCHA',
      'Choose verification method (phone, authenticator app, or backup email)',
      'Follow the prompts to set a new password',
      'Your new password must be at least 12 characters with mixed case, numbers, and symbols',
    ],
    relatedLinks: [
      { title: 'Self-Service Password Reset', url: 'https://aka.ms/sspr' },
      { title: 'Password Policy', url: 'https://intranet.company.com/it/password-policy' },
    ],
    escalationRequired: false,
  },
  vpn_help: {
    message: 'Here are the steps to connect to the corporate VPN.',
    steps: [
      'Open the GlobalProtect / Cisco AnyConnect application',
      'Enter the VPN gateway address: vpn.company.com',
      'Sign in with your corporate credentials + MFA',
      'If the connection fails, verify your internet connection and retry',
      'For persistent issues, try disconnecting and reconnecting',
    ],
    relatedLinks: [
      { title: 'VPN Setup Guide', url: 'https://intranet.company.com/it/vpn-setup' },
      { title: 'VPN Troubleshooting', url: 'https://intranet.company.com/it/vpn-troubleshoot' },
    ],
    escalationRequired: false,
  },
  software_install: {
    message: 'Software installation requests are handled through the self-service portal.',
    steps: [
      'Open the Company Portal app on your device',
      'Browse or search for the software you need',
      'Click Install – most approved software installs automatically',
      'If the software is not in the portal, submit a software request form',
      'Requests are reviewed within 2 business days',
    ],
    relatedLinks: [
      { title: 'Software Catalog', url: 'https://companyportal.company.com' },
      { title: 'Software Request Form', url: 'https://jira.company.com/servicedesk/software-request' },
    ],
    escalationRequired: false,
  },
  hardware_issue: {
    message: 'For hardware issues, I will create a support ticket and dispatch a technician.',
    steps: [
      'Describe the hardware problem in detail',
      'A support ticket will be created automatically',
      'A technician will contact you within 4 business hours',
      'For urgent issues, call the IT help desk: ext. 5500',
    ],
    escalationRequired: true,
    ticketCreated: true,
  },
  network_issue: {
    message: 'Let\'s troubleshoot your network connectivity issue.',
    steps: [
      'Confirm whether other devices on the same network are affected',
      'Try restarting your network adapter: Settings → Network → Disable then Enable',
      'Release and renew your IP address: run "ipconfig /release" then "ipconfig /renew" in Command Prompt',
      'Flush DNS cache: run "ipconfig /flushdns"',
      'If on WiFi, try forgetting and reconnecting to the network',
      'If issues persist, check the IT status page for outages',
    ],
    relatedLinks: [
      { title: 'IT Status Page', url: 'https://status.company.com' },
    ],
    escalationRequired: false,
  },
  account_unlock: {
    message: 'I can unlock your Active Directory account.',
    steps: [
      'Your account will be unlocked within 2 minutes',
      'Wait 2 minutes, then try logging in again',
      'If you are still locked out, your password may have also expired',
      'Use the Self-Service Password Reset portal at https://aka.ms/sspr',
    ],
    relatedLinks: [
      { title: 'Self-Service Password Reset', url: 'https://aka.ms/sspr' },
    ],
    escalationRequired: false,
  },
  printer_issue: {
    message: 'Let\'s get your printer working again.',
    steps: [
      'Restart the printer (power off, wait 30 seconds, power on)',
      'Check that all cables are properly connected',
      'On your PC, go to Settings → Printers & scanners',
      'Remove the printer and re-add it',
      'If using a network printer, verify you are on the corporate network or VPN',
      'Download the latest driver from the IT printer portal',
    ],
    relatedLinks: [
      { title: 'Printer Driver Portal', url: 'https://intranet.company.com/it/printers' },
    ],
    escalationRequired: false,
  },
  email_issue: {
    message: 'Let\'s troubleshoot your email issue.',
    steps: [
      'Try accessing your email via the web: https://outlook.office.com',
      'If web access works, the issue is with the desktop app',
      'In Outlook desktop: File → Account Settings → Repair your account',
      'Clear the Outlook cache: close Outlook, delete the .ost file, reopen Outlook',
      'Ensure Outlook is up to date via Microsoft Update',
    ],
    relatedLinks: [
      { title: 'Outlook Web Access', url: 'https://outlook.office.com' },
    ],
    escalationRequired: false,
  },
  general_it_help: {
    message: 'I\'m here to help with IT support. Here are the most common things I can assist with.',
    steps: [
      'Password resets and account unlocks',
      'VPN connectivity issues',
      'Software installation requests',
      'Device management (restart, lock)',
      'Network troubleshooting',
      'Printer and email support',
    ],
    relatedLinks: [
      { title: 'IT Help Desk Portal', url: 'https://jira.company.com/servicedesk' },
      { title: 'IT Knowledge Base', url: 'https://intranet.company.com/it/kb' },
    ],
    escalationRequired: false,
  },
  ticket_status: {
    message: 'I\'ll look up your support ticket status.',
    steps: [
      'Checking ticket details now…',
      'You can also view all your tickets at https://jira.company.com/servicedesk/my-tickets',
    ],
    relatedLinks: [
      { title: 'My Support Tickets', url: 'https://jira.company.com/servicedesk/my-tickets' },
    ],
    escalationRequired: false,
  },
};

export function getInformationalResponse(
  intent: InformationalIntent,
  _entities: IntentEntity[],
): InformationalResponse {
  const entry = KNOWLEDGE_BASE[intent];
  return {
    intent,
    ...entry,
  };
}
