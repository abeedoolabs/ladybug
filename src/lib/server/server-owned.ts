/**
 * Writes to fields the blueprint marks server-owned (`expose: { create: false, update: false }`).
 *
 * Those fields are deliberately absent from the generated create/update contracts, and
 * the generated services keep their repositories private, so there is no service method
 * that writes them. The blueprint docs say to "populate them in the service, a hook, or a
 * default"; this app has none of those for computed values, so they are written here.
 *
 * (Client keys used to be written here too; their `key` is now a `secretKey` field, which
 * the generated service hashes on create.)
 *
 * Every update here is called on a record the caller has already been given (by a
 * tenant-scoped service call, or by findClientKeyByHash below), and matches on the record's
 * own `orgId` too, so a wrong id cannot reach another organisation's row.
 * Keep it that way: this module is the one place in the app that touches models.
 */
import { createHash } from 'node:crypto';
import { BackendModel } from '@core/models/backend.model';
import { ClientKeyModel } from '@core/models/clientkey.model';
import { ChannelModel } from '@core/models/channel.model';

/**
 * The client key a report request presented, found by its SHA-256.
 *
 * This is the lookup the field docs prescribe for a `secretKey` (.radish/docs/blueprints/
 * fields.md, "The hash is SHA-256, and that is the point"), and the same one the builtin
 * ApiKey uses in core/auth/verify.ts. It has to come before any service call: the caller has
 * no identity, and which organisation it belongs to is what this answers.
 */
export async function findClientKeyByHash(presented: string) {
  const keyHash = createHash('sha256').update(presented).digest('hex');
  const row: any = await ClientKeyModel.findOne({ keyHash }).lean().exec();
  if (!row) return null;
  return {
    id: String(row._id),
    orgId: String(row.orgId),
    projectId: String(row.projectId),
    name: String(row.name ?? ''),
    kind: String(row.kind ?? ''),
    labels: (row.labels ?? []) as string[],
    titlePrefix: String(row.titlePrefix ?? ''),
    allowedOrigins: (row.allowedOrigins ?? []) as string[],
    ratePerHour: Number(row.ratePerHour ?? 30),
    active: row.active !== false,
    expiresAt: row.expiresAt ? new Date(row.expiresAt) : null
  };
}

/** A report came in on this key. */
export async function touchClientKey(key: { id: string; orgId: string }) {
  await ClientKeyModel.updateOne({ _id: key.id, orgId: key.orgId }, { $set: { lastUsedAt: new Date() } }).exec();
}

/** Record the outcome of a "test connection" on a backend the caller may administer. */
export async function setBackendCheck(
  record: { id: string; orgId: string },
  check: { ok: boolean; message: string }
) {
  await BackendModel.updateOne(
    { _id: record.id, orgId: record.orgId },
    {
      $set: {
        lastCheckStatus: check.ok ? 'ok' : 'failed',
        lastCheckMessage: check.message.slice(0, 500),
        lastCheckAt: new Date()
      }
    }
  ).exec();
}

/** Record the outcome of the last send on a notification channel (a report or a test). */
export async function setChannelResult(
  channel: { id: string; orgId: string },
  result: { ok: boolean; message: string }
) {
  await ChannelModel.updateOne(
    { _id: channel.id, orgId: channel.orgId },
    { $set: { lastStatus: result.ok ? 'ok' : 'failed', lastMessage: result.message.slice(0, 500), lastAt: new Date() } }
  ).exec();
}
