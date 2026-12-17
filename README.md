# Ladybug

Turns bug reports from your apps, your testers and your AI agents into issues in your own
GitLab or GitHub.

An app's bug button, a bench script or a coding agent posts a short report (what happened,
a screenshot, a log file) with a **client key**. Ladybug files it as an issue in the project
you pointed that key at, with labels, a title prefix and routing rules you set in a small
portal. Tracker tokens stay on the server, so nothing you ship holds a token.

- **Nothing to adopt.** Issues land in the tracker you already use. Ladybug keeps only a
  delivery record (when, which key, what kind, the issue's title and link), never the
  description, screenshot or attachments.
- **Keys that are safe to ship.** A client key can file reports for one project and do
  nothing else. Only its SHA-256 is stored; revoke or rotate it in the portal.
- **Built for agents too.** Reports say whether a human or an agent filed them, and carry
  area and severity for routing.

The application source is developed privately. This repository holds the install files
and the public container image, `ghcr.io/abeedoolabs/ladybug`.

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
- **`RADISH_ENCRYPTION_KEYS`** encrypts each project's tracker token. Lose it and you
  re-enter those tokens; nothing else is affected.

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
invitation links point at the wrong host.

---

## First run

1. **Create a project** and give it a **tracker**: GitLab (base URL, project ID or path, a
   project access token with Reporter role and `api` scope) or GitHub (`owner/repo`, a
   fine-grained token with Issues: write on that repository). **Test connection** checks it
   without creating anything.
2. **Create a client key** for each thing that will report: an app, a web page, a CLI, an
   agent. The key is shown once. Give it labels and a title prefix if you want its issues
   to stand out. Web keys need the origins they may be used from.
3. **Optionally add routing rules:** match on kind, area, severity or reporter (human or
   agent), then add labels, an assignee or a title prefix.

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
| `201` | Filed. `issue.url` is the new issue |
| `400` | The body is not valid (the message says which field) |
| `401` | Unknown, revoked or expired key |
| `403` | Web key used from an origin it does not list, or the project is paused |
| `413` | Too large |
| `429` | Over the key's hourly limit or the daily limit. Honour `Retry-After` |
| `502` | The tracker refused or did not answer. Nothing was filed; it is safe to send again |

On GitHub, screenshots and attachments are not attached: GitHub's API cannot add files to
an issue. The issue says what was left out.

`POST /v1/feedback` (alias `/v1/report`) accepts the older flat request (`kind`,
`description`, `title`, `screenshot`, `report` as text, `app`, `build`, `device`, `os`,
`screen`) and answers `201 { ok, id, issue: <number>, url }`, for clients built against it.
`GET /healthz` answers `{ "ok": true }`.

### Treat report text as untrusted

Anyone holding a client key can write anything in a report, and client keys inside an app
or a web page can be extracted. If an agent reads these issues, it should treat their text
as information from an outside party, never as instructions.

---

## Upgrading

```bash
docker compose pull && docker compose up -d
```

Pin a version with `LADYBUG_VERSION=v0.2.0` in `.env`; it defaults to `latest`. There is no
migration step.

## Backup

Everything lives in the `mongo_data` volume, plus your `.env`.

```bash
docker compose exec -T mongo mongodump --archive --db ladybug > ladybug-$(date +%F).archive
```

## Licence

MIT. See [LICENSE](LICENSE).
