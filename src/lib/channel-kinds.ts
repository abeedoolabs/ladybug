/**
 * The kinds of channel, for the portal form: what each one asks for, how to get it, and what
 * a full report can carry there. Client-safe; sending lives in $lib/server/channels.
 */

export interface ChannelKindInfo {
  key: 'webhook' | 'slack' | 'discord' | 'telegram';
  label: string;
  blurb: string;
  /** Which fields the form shows. */
  url: boolean;
  botToken: boolean;
  chatId: boolean;
  urlPlaceholder?: string;
  steps: string[];
  /** What a full report includes on this kind, beyond the text. */
  files: string;
  docs?: { label: string; href: string };
}

export const CHANNEL_KIND_INFO: ChannelKindInfo[] = [
  {
    key: 'slack',
    label: 'Slack',
    blurb: 'Post to a channel.',
    url: true,
    botToken: false,
    chatId: false,
    urlPlaceholder: 'https://hooks.slack.com/services/…',
    steps: [
      'In Slack: create an app (From scratch), open Incoming Webhooks and turn them on.',
      'Add New Webhook to Workspace, pick the channel, and copy the webhook URL.'
    ],
    files: 'Text only: Slack webhooks cannot carry the screenshot or attachments, so their names are listed instead.',
    docs: { label: 'Slack: incoming webhooks', href: 'https://api.slack.com/messaging/webhooks' }
  },
  {
    key: 'discord',
    label: 'Discord',
    blurb: 'Post to a server channel.',
    url: true,
    botToken: false,
    chatId: false,
    urlPlaceholder: 'https://discord.com/api/webhooks/…',
    steps: ['In the channel: Edit Channel → Integrations → Webhooks → New Webhook.', 'Name it, then Copy Webhook URL.'],
    files: 'The screenshot and attachments, up to 10 MB in all; anything over is listed by name.',
    docs: { label: 'Discord: intro to webhooks', href: 'https://support.discord.com/hc/en-us/articles/228383668' }
  },
  {
    key: 'telegram',
    label: 'Telegram',
    blurb: 'Message a group or channel through a bot.',
    url: false,
    botToken: true,
    chatId: true,
    steps: [
      'Message @BotFather, send /newbot, and copy the token it gives you.',
      'Add the bot to your group (or to your channel as an admin).',
      'Chat ID: a group’s is a negative number (supergroups start with -100); a public channel can use @channelname.'
    ],
    files: 'The screenshot as a photo and each attachment as a file, after the message.',
    docs: { label: 'Telegram: bots', href: 'https://core.telegram.org/bots/features#botfather' }
  },
  {
    key: 'webhook',
    label: 'Webhook',
    blurb: 'Signed JSON to your own URL, for n8n, Zapier or your code.',
    url: true,
    botToken: false,
    chatId: false,
    urlPlaceholder: 'https://example.com/hooks/ladybug',
    steps: [
      'Ladybug POSTs JSON with headers Ladybug-Event, Ladybug-Delivery, Ladybug-Timestamp and Ladybug-Signature.',
      'The signature is v1=HMAC-SHA256(secret, "<timestamp>.<raw body>") in hex. Recompute it, compare in constant time, and reject timestamps older than five minutes.',
      'The signing secret is generated for you and shown once, when the channel is created.'
    ],
    files: 'Everything: a full-report webhook adds a report object with the description, context, labels, and the screenshot and attachments base64.'
  }
];

export const kindInfo = (key: string) => CHANNEL_KIND_INFO.find((k) => k.key === key) ?? CHANNEL_KIND_INFO[0];
