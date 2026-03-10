import type { DeviceActionIntent } from '@teams-it-bot/shared';

const ACTION_LABELS: Record<DeviceActionIntent, string> = {
  restart_machine: 'Restart Machine',
  lock_machine: 'Lock Machine',
  unlock_machine: 'Unlock Machine',
  remote_wipe: 'Remote Wipe',
  enable_device: 'Enable Device',
  disable_device: 'Disable Device',
};

const ACTION_ICONS: Record<DeviceActionIntent, string> = {
  restart_machine: '🔄',
  lock_machine: '🔒',
  unlock_machine: '🔓',
  remote_wipe: '⚠️',
  enable_device: '✅',
  disable_device: '⛔',
};

type ActionStatus = 'pending' | 'success' | 'error';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildDeviceActionCard(
  action: DeviceActionIntent,
  status: ActionStatus,
  message?: string,
): Record<string, unknown> {
  const label = ACTION_LABELS[action];
  const icon = ACTION_ICONS[action];

  const bodyItems: unknown[] = [
    {
      type: 'TextBlock',
      size: 'Large',
      weight: 'Bolder',
      text: `${icon} ${label}`,
    },
  ];

  if (status === 'pending') {
    bodyItems.push({
      type: 'TextBlock',
      text: `Are you sure you want to ${label.toLowerCase()}? This action cannot be undone immediately.`,
      wrap: true,
    });
  } else {
    bodyItems.push({
      type: 'TextBlock',
      text: message ?? (status === 'success' ? 'Action completed successfully.' : 'Action failed.'),
      wrap: true,
      color: status === 'success' ? 'Good' : 'Attention',
    });
  }

  const card: Record<string, unknown> = {
    type: 'AdaptiveCard',
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
    version: '1.5',
    body: bodyItems,
  };

  if (status === 'pending') {
    card.actions = [
      {
        type: 'Action.Submit',
        title: 'Confirm',
        data: { action: 'confirm_device_action', intent: action },
        style: 'destructive',
      },
      {
        type: 'Action.Submit',
        title: 'Cancel',
        data: { action: 'cancel_device_action', intent: action },
      },
    ];
  }

  return card;
}
