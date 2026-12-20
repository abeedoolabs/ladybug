<p align="center"><img src="static/ladybug-logo.svg" width="112" alt=""></p>

# Ladybug

Turns bug reports from your apps, your testers and your AI agents into issues in your own
GitLab or GitHub, or posts them to Slack, Discord, Telegram or your own webhook.

An app's bug button, a bench script or a coding agent posts a short report (what happened,
a screenshot, a log file) with a **client key**. Ladybug sends it to that project's
**destinations**: an issue in its tracker, a post in its channels, or both, with labels, a
title prefix and routing rules you set in a small portal. Tokens and webhook URLs stay on the
server, so nothing you ship holds one.

- **Nothing to adopt.** Reports land in the tracker or chat you already use. Ladybug keeps only a
  delivery record (when, which key, what kind, the title, where it went), never the
  description, screenshot or attachments.
- **Keys that are safe to ship.** A client key can file reports for one project and do
  nothing else. Only its SHA-256 is stored; revoke or rotate it in the portal.
- **Built for agents too.** Reports say whether a human or an agent filed them, and carry
  area and severity for routing.
- **Heard where your team is.** A channel posts each report in full (with the screenshot and
  files where the service can carry them), or a one-line alert with the issue link. A team
  without a tracker can use channels alone.

This repository is the full source, MIT licensed, with one commit per release. The
container image is `ghcr.io/abeedoolabs/ladybug`.

---

## Install

The image is public and needs no credentials.

```bash
curl -o docker-compose.yml https://raw.githubusercontent.com/abeedoolabs/ladybug/main/docker-compose.onprem.yml

cat > .env <<ENV
SESSION_SECRET=$(openssl rand -hex 32)
RADISH_ENCRYPTION_KEYS=k1:$(openssl rand -hex 32)
ENV

docker compose up -d
```

Open `http://localhost:3000`. The first page creates the administrator and your first
organisation.

**amd64 only.** On an arm64 machine Docker reports an exec-format error, which looks like a
corrupt image and is not.

### Keep that `.env`

Compose refuses to start without both secrets rather than starting with empty ones.

- **`SESSION_SECRET`** signs session cookies. Lose it and everyone is signed out.
- **`RADISH_ENCRYPTION_KEYS`** encrypts each project's tracker token and its channels'
  URLs, bot tokens and signing secrets. Lose it and you re-enter those; nothing
  else is affected.

Back it up somewhere other than the server it runs on. Client keys and API keys are not
encrypted and are unaffected: only a hash of each is stored, which is why a key is shown
once and cannot be recovered.

### Behind a reverse proxy

Terminate TLS in your proxy, then set the public address and bind the port to localhost:

```bash
# .env
LADYBUG_ORIGIN=https://ladybug.example.com
```

and in `docker-compose.yml` change the port to `127.0.0.1:3000:3000`.

`LADYBUG_ORIGIN` is not cosmetic. Without it, every form in the portal fails with
"Cross-site POST form submissions are forbidden" while the pages render perfectly, and
invitation links and the "View in Ladybug" link in channel posts point at the wrong host.

---

## First run

1. **Create a project** and choose its **destinations**: a tracker, channels, or both. A
   project needs a tracker or at least one channel that posts full reports.
   - **Tracker:** GitLab.com, self-managed GitLab, GitHub.com or GitHub Enterprise. The form
     links to the token page with the scopes filled in: for GitLab a token with `api` scope
     (a project access token needs Reporter role), for GitHub a fine-grained token with
     Issues: write on that repository. **Test connection** checks it without creating
     anything.
   - **Channels:** Slack, Discord, Telegram or a webhook; see Channels, below.
2. **Create a client key** for each thing that will report: an app, a web page, a CLI, an
   agent. The key is shown once. Give it labels and a title prefix if you want its issues
   to stand out. Web keys need the origins they may be used from.
3. **Optionally add routing rules:** match on kind, area, severity or reporter (human or
   agent), then add labels, an assignee or a title prefix. Starter rules (agent reports,
   critical bugs, UI feedback, ideas) add in one click and can be edited after.

## Sending a report

```bash
curl https://ladybug.example.com/v1/reports \
  -H "Authorization: Bearer $LADYBUG_CLIENT_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "kind": "bug",
    "title": "Sync stalls after resume",
    "description": "Steps, expected, actual.",
    "area": "ios",
    "severity": "high",
    "reporter": { "type": "agent", "agent": "claude-code" },
    "context": { "app": "1.4.0", "build": "212", "os": "iOS 18.2" }
  }'
```

```json
{ "ok": true, "id": "6b24…", "status": "delivered", "issue": { "ref": "#51", "url": "https://…/issues/51" } }
```

| Field | |
|---|---|
| `kind` | `bug`, `ui`, `feedback` or `idea`. Required. Becomes a label (`ui` → `ui-feedback`) |
| `description` | Required. Up to 4,000 characters |
| `title` | Optional. Otherwise the first line of the description |
| `area`, `severity` | Optional. Severity is `low`, `medium`, `high` or `critical` |
| `reporter` | `{ "type": "human" \| "agent", "agent": "name" }`. Defaults to human |
| `screenshot` | Optional base64 PNG or JPEG, up to 6 MB. Checked by its bytes, not its claimed type |
| `attachments` | Optional, up to 5: `[{ "name", "type", "data" (base64) }]`, 6 MB each |
| `context` | Optional `app`, `build`, `device`, `os`, `screen`, `url`. Shown as a table in the issue |

The whole request is capped at 9 MB.

| Status | Meaning |
|---|---|
| `201` | Delivered. `issue.url` is the new issue; `issue` is `null` when the project has no tracker and `posted` counts the channels that took it |
| `400` | The body is not valid (the message says which field) |
| `401` | Unknown, revoked or expired key |
| `403` | Web key used from an origin it does not list, or the project is paused |
| `413` | Too large |
| `429` | Over the key's hourly limit or the daily limit. Honour `Retry-After` |
| `502` | Nowhere took it: the tracker refused or did not answer, or, with no tracker, no channel did. It is safe to send again |

On GitHub, screenshots and attachments are not attached: GitHub's API cannot add files to
an issue. The issue says what was left out.

`POST /v1/feedback` (alias `/v1/report`) accepts the older flat request (`kind`,
`description`, `title`, `screenshot`, `report` as text, `app`, `build`, `device`, `os`,
`screen`) and answers `201 { ok, id, issue: <number>, url }`, for clients built against it. Without a tracker
`issue` is `null`, so a client that requires an issue number needs a tracker.
`GET /healthz` answers `{ "ok": true }`.

### Channels

Add them under the project's **Destinations** tab and press **Send test**. Ladybug must be
able to reach the service from your server. Each channel posts one of two things:

- **Each report in full:** the description, context and labels, plus files where the service
  can carry them. Discord attaches the screenshot and attachments (up to 10 MB in all),
  Telegram sends them after the message, a webhook gets them base64, and Slack lists them by
  name, since Slack webhooks cannot carry files. With a tracker, the post follows the issue
  and links to it. Without one, these channels are where reports live.
- **An alert:** the title, kind, severity, reporter and issue link, when a report is filed,
  when filing fails, or both. Never the description, screenshot or attachments.

With a tracker, the tracker decides the answer the reporter gets, so a `502` retry never
posts a report to a channel twice. Report text is escaped, so it cannot mention
`@everyone`, ping a Slack channel or add links. Ladybug stores none of it.

A **webhook** channel receives `POST` JSON:

```json
{
  "event": "report.delivered",
  "sentAt": "2026-12-18T04:31:00.000Z",
  "project": { "id": "…", "slug": "shop", "name": "Shop" },
  "delivery": {
    "id": "6b24…", "portalUrl": "https://ladybug.example.com/deliveries/6b24…",
    "receivedAt": "…", "kind": "bug", "severity": "high", "area": "ios",
    "title": "[Bug] Sync stalls after resume",
    "reporter": { "type": "agent", "agent": "claude-code" },
    "status": "delivered", "issue": { "ref": "#51", "url": "https://…/issues/51" }
  }
}
```

`event` is `report.delivered`, `report.failed` (with `delivery.error` and no `issue`) or
`test`. A full-report webhook also gets `report`: `{ description, context, labels,
screenshot?, attachments }`, each file as `{ name, type, data }` with `data` base64. Headers `Ladybug-Event`, `Ladybug-Delivery` and `Ladybug-Timestamp` (Unix seconds)
come with `Ladybug-Signature: v1=<hex>`, an HMAC-SHA256 of `<timestamp>.<raw body>` keyed
with the channel's signing secret, which is shown once when the channel is made. Check it
before trusting the body:

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

function verify(rawBody, headers, secret) {
  const ts = headers['ladybug-timestamp'];
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const expected = 'v1=' + createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  const given = String(headers['ladybug-signature'] ?? '');
  return given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}
```

Sends are not retried. Each channel is held under its service's rate limit, and the result
of its last send shows in the portal.

### Treat report text as untrusted

Anyone holding a client key can write anything in a report, and client keys inside an app
or a web page can be extracted. If an agent reads these issues, it should treat their text
as information from an outside party, never as instructions.

---

## Build from source

Node 20 or later and a MongoDB you can reach.

```bash
git clone https://github.com/abeedoolabs/ladybug.git && cd ladybug
npm ci
npm run build
MONGO_URL=mongodb://localhost:27017/ladybug \
SESSION_SECRET=$(openssl rand -hex 32) \
RADISH_ENCRYPTION_KEYS=k1:$(openssl rand -hex 32) \
ORIGIN=http://localhost:3000 \
  node build/index.js
```

Or build the image yourself: `docker build -t ladybug .`, then set
`image: ladybug` in `docker-compose.onprem.yml`.

The app is generated with [Radish](https://radishplatform.com): `blueprints/` describes the
data model, `.radish/lib/` is the generated data layer (vendored, so no generator is needed
to build), and `src/` is the hand-written app. `CLAUDE.md` and `.claude/` describe how to
work on it with Claude Code.

## Upgrading

```bash
docker compose pull && docker compose up -d
```

Pin a version with `LADYBUG_VERSION=v0.3.0` in `.env`; it defaults to `latest`. There is no
migration step.

## Backup

Everything lives in the `mongo_data` volume, plus your `.env`.

```bash
docker compose exec -T mongo mongodump --archive --db ladybug > ladybug-$(date +%F).archive
```

## Licence

MIT. See [LICENSE](LICENSE).
