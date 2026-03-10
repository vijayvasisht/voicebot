// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildEscalationCard(reason: string): Record<string, unknown> {
  return {
    type: 'AdaptiveCard',
    $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
    version: '1.5',
    body: [
      {
        type: 'TextBlock',
        size: 'Large',
        weight: 'Bolder',
        text: '👤 Connecting You to an IT Agent',
      },
      {
        type: 'TextBlock',
        text: "I'm transferring you to a live IT support agent who can assist you further.",
        wrap: true,
      },
      {
        type: 'FactSet',
        facts: [
          { title: 'Reason', value: reason },
          { title: 'Expected wait', value: '2–5 minutes' },
          { title: 'Help desk phone', value: 'ext. 5500' },
        ],
      },
    ],
    actions: [
      {
        type: 'Action.OpenUrl',
        title: 'Open Support Portal',
        url: 'https://jira.company.com/servicedesk',
      },
    ],
  };
}
