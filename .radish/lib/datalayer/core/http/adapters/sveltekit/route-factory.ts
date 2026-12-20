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

import { adaptHandler } from './index';
import { createEntityHandlers, createMetadataHandlers } from '../../core/generic-handlers';
/**
 * Service class registry for dynamic handler creation
 * This allows the factory to find the correct service class by entity name
 */
const SERVICE_REGISTRY = new Map<string, new (auth: any) => any>();
/**
 * Register a service class for an entity
 * Called by each entity's handler file to make the service available
 */
export function registerService(entityName: string, ServiceClass: new (auth: any) => any) {
  SERVICE_REGISTRY.set(entityName.toLowerCase(), ServiceClass);
}
/**
 * Create standard CRUD route handlers for an entity
 * Maintains all security, validation, and error handling
 */
export function createRouteHandlers(entityName: string, operations: string[] = ['list', 'create']) {
  const ServiceClass = SERVICE_REGISTRY.get(entityName.toLowerCase());
  if (!ServiceClass) {
    throw new Error(`Service not registered for entity: ${entityName}`);
}
  const handlers = createEntityHandlers(ServiceClass);
  const result: Record<string, any> = {};
  // Map operations to HTTP methods and handler functions
  const methodMap: Record<string, { method: string; handler: string }> = {
    list: { method: 'GET', handler: 'list' },
    create: { method: 'POST', handler: 'create' },
    get: { method: 'GET', handler: 'get' },
    update: { method: 'PATCH', handler: 'update' },
    remove: { method: 'DELETE', handler: 'remove' },
    count: { method: 'GET', handler: 'count' },
    increment: { method: 'PATCH', handler: 'increment' }
};
  for (const operation of operations) {
    const mapping = methodMap[operation];
    if (mapping) {
      result[mapping.method] = adaptHandler(handlers[mapping.handler as keyof typeof handlers]);
}
}
  return result;
}
/**
 * Create metadata route handlers for an entity
 * Maintains all security, validation, and error handling
 */
export function createMetadataRouteHandlers(entityName: string, operations: string[] = ['getAll', 'getEntity', 'getFields', 'getField']) {
  const ServiceClass = SERVICE_REGISTRY.get(entityName.toLowerCase());
  if (!ServiceClass) {
    throw new Error(`Service not registered for entity: ${entityName}`);
}
  const handlers = createMetadataHandlers(ServiceClass);
  const result: Record<string, any> = {};
  // All metadata operations are GET requests
  for (const operation of operations) {
    if (handlers[operation as keyof typeof handlers]) {
      result.GET = adaptHandler(handlers[operation as keyof typeof handlers]);
      break; // Metadata endpoints typically only have one GET handler per route
}
}
  return result;
}