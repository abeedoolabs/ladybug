/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Entity:     Delivery
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

import { DeliveryService } from "@services/delivery.service";
import { createEntityHandlers } from "./generic-handlers";
import { registerService } from "../adapters/sveltekit/route-factory";
// Register service for dynamic route creation
registerService('delivery', DeliveryService);
/**
 * Delivery handlers using generic factory
 * Eliminates code duplication while maintaining same API
 */
export function makeDeliveryHandlers() {
  return createEntityHandlers(DeliveryService);
}