/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

/**
 * Sample-data runner.
 *
 * Writes through services, so every record it creates is validated, owned, and —
 * on a partitioned entity — stamped with the tenant carried by `auth`. That is the
 * whole reason this runs here rather than in the CLI.
 *
 * Entities are visited in dependency order so references resolve against rows that
 * already exist. Ids created in one step become the reference pool for the next.
 */

import { generateRecords } from './generate';
import type { FieldMeta } from './generate';

import {
  OrgService,
  ProjectService,
  BackendService,
  ChannelService,
  ClientKeyService,
  RoutingRuleService,
  DeliveryService,
  PendingReportService,
} from '../../services';
import {
  OrgFieldsMetadata,
  ProjectFieldsMetadata,
  BackendFieldsMetadata,
  ChannelFieldsMetadata,
  ClientKeyFieldsMetadata,
  RoutingRuleFieldsMetadata,
  DeliveryFieldsMetadata,
  PendingReportFieldsMetadata,
} from '../../contracts/metadata';

export interface MockOptions {
  /** Records per entity. */
  count?: number;
  /** Entity names to populate. Omit for all of them. */
  only?: string[];
}

export interface MockResult {
  created: Record<string, number>;
  errors: Array<{ entity: string; message: string }>;
}

/** Every entity this app can populate, in dependency order. */
export const MOCKABLE_ENTITIES: string[] = [
  'Org',
  'Project',
  'Backend',
  'Channel',
  'ClientKey',
  'RoutingRule',
  'Delivery',
  'PendingReport',
];

/**
 * The tenancy boundary (Org) is NOT populated.
 *
 * Setup creates the first one and the caller is acting inside it. Minting extra
 * tenants full of sample data would put rows where nobody is looking, which is the
 * exact failure the CLI version had.
 */
export const TENANCY_BOUNDARY: string | null = 'Org';

/**
 * @param auth  the acting principal. On a tenanted app this MUST carry the tenant the
 *              data belongs in — services read it to stamp each write.
 */
export async function runMock(auth: any, options: MockOptions = {}): Promise<MockResult> {
  const count = Math.max(1, Math.min(options.count ?? 5, 200));
  const only = options.only?.length ? new Set(options.only) : null;

  const created: Record<string, number> = {};
  const errors: Array<{ entity: string; message: string }> = [];
  const refIdPool: Record<string, string[]> = {};

  const steps: Array<{ name: string; make: () => any; fields: Record<string, FieldMeta> }> = [
    { name: 'Org', make: () => new OrgService(auth), fields: OrgFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'Project', make: () => new ProjectService(auth), fields: ProjectFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'Backend', make: () => new BackendService(auth), fields: BackendFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'Channel', make: () => new ChannelService(auth), fields: ChannelFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'ClientKey', make: () => new ClientKeyService(auth), fields: ClientKeyFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'RoutingRule', make: () => new RoutingRuleService(auth), fields: RoutingRuleFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'Delivery', make: () => new DeliveryService(auth), fields: DeliveryFieldsMetadata as unknown as Record<string, FieldMeta> },
    { name: 'PendingReport', make: () => new PendingReportService(auth), fields: PendingReportFieldsMetadata as unknown as Record<string, FieldMeta> },
  ];

  for (const step of steps) {
    if (only && !only.has(step.name)) continue;
    if (TENANCY_BOUNDARY && step.name === TENANCY_BOUNDARY) continue;

    const svc = step.make();
    const records = generateRecords(step.fields, count, { refIdPool });
    const ids: string[] = [];

    for (const record of records) {
      try {
        // One at a time, not insertMany: a service create is where validation,
        // ownership and the tenant stamp happen, and one bad record should not
        // discard the batch.
        const doc = await svc.create(record);
        if (doc?.id) ids.push(String(doc.id));
      } catch (err: any) {
        errors.push({ entity: step.name, message: err?.message || String(err) });
      }
    }

    created[step.name] = ids.length;
    if (ids.length) refIdPool[step.name] = ids;
  }

  return { created, errors };
}
