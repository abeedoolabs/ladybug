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

import type { RequestContext } from './types';
import { createServiceAuth } from '../../auth/service-auth';
import { MetadataService } from '../../../services/metadata.service';
/**
 * Global metadata handlers - thin shim to MetadataService
 * Follows DRY principle: all logic in service layer
 */
export function makeGlobalMetadataHandlers() {
  const getAll = async (ctx: RequestContext) => {
    const { auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new MetadataService(serviceAuth);
    const metadata = await service.getAllEntitiesMetadata();
    return { entities: metadata };
};
  const getEntityList = async (ctx: RequestContext) => {
    const { auth } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new MetadataService(serviceAuth);
    const entities = await service.getEntityList();
    return { entities };
};
  const getEntity = async (ctx: RequestContext) => {
    const { auth, params } = ctx;
    const serviceAuth = createServiceAuth(auth);
    const service = new MetadataService(serviceAuth);
    const entityName = params?.entity;
    if (!entityName) {
      throw new Error('Entity name required');
}
    const metadata = await service.getEntityMetadata(entityName);
    return metadata;
};
  return {
    getAll,
    getEntityList,
    getEntity
};
}