import type { InformationalResponse } from '@teams-it-bot/shared';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildInformationalCard(response: InformationalResponse): Record<string, unknown> {
  const bodyItems: unknown[] = [
    {
      type: 'TextBlock',
      size: 'Medium',
      weight: 'Bolder',
      text: response.message,
      wrap: true,
    },
  ];

  if (response.steps && response.steps.length > 0) {
    bodyItems.push({
      type: 'TextBlock',
      text: '**Steps:**',
      weight: 'Bolder',
      spacing: 'Medium',
    });
    response.steps.forEach((step, i) => {
      bodyItems.push({
        type: 'TextBlock',
        text: `${i + 1}. ${step}`,
        wrap: true,
        spacing: 'Small',
      });
    });
  }

  if (response.escalationRequired) {
    bodyItems.push({
      type: 'TextBlock',
      text: '⚠️ This issue requires escalation to a live IT agent.',
      color: 'Warning',
      wrap: true,
      spacing: 'Medium',
    });
  }

  if (response.ticketCreated && response.ticketId) {
    bodyItems.push({
      type: 'TextBlock',
      text: `✅ Support ticket created: **${response.ticketId}**`,
      color: 'Good',
      wrap: true,
    });
  }

  const actions: unknown[] = [];

  if (response.relatedLinks && response.relatedLinks.length > 0) {
    response.relatedLinks.slice(0, 3).forEach((link) => {
      actions.push({
        type: 'Action.OpenUrl',
        title: link.title,
        url: link.url,
      });
    });
  }

  const card: Record<string, unknown> = {
    type: 'AdaptiveCard',
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
    version: '1.5',
    body: bodyItems,
  };

  if (actions.length > 0) {
    card.actions = actions;
  }

  return card;
}
