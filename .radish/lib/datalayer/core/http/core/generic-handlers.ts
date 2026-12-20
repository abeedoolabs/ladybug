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

import type { RequestContext } from "./types";
import { createServiceAuth } from "@core/auth/service-auth";
/**
 * Generic handler factory for standard CRUD operations
 * Eliminates duplication across 20+ handler files
 */
export function createEntityHandlers<TService>(
  ServiceClass: new (auth: any) => TService,
    serviceMethods: {
    list?: string;
    get?: string;
    create?: string;
    update?: string;
    remove?: string;
    count?: string;
    bulkCreateWithValidation?: string;
} = {}
) {
  // Default method names (can be overridden)
  const methods = {
    list: 'list',
    get: 'get',
    create: 'create',
    update: 'update',
    remove: 'remove',
    count: 'count',
    increment: 'increment',
    bulkCreateWithValidation: 'bulkCreateWithValidation',
    ...serviceMethods
};
  return {
    list: async (ctx: RequestContext) => {
      const { query, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      // Support ?fields=name,category (or ?select=) for field projection
      const listQuery = { ...query };
      const rawFields = listQuery.fields || listQuery.select;
      if (rawFields) {
        listQuery.select = String(rawFields).split(',').map((f: string) => f.trim());
        delete listQuery.fields;
}
      return svc[methods.list](listQuery);
  },
    get: async (ctx: RequestContext) => {
      const { params, query, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      const options: any = {};
      if (query?.populate) options.populate = query.populate;
      if (query?.fields) options.select = String(query.fields).split(',').map((f: string) => f.trim());
      return svc[methods.get](params.id, options.populate, options.select);
  },
    create: async (ctx: RequestContext) => {
      const { body, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      return svc[methods.create](body);
  },
    update: async (ctx: RequestContext) => {
      const { params, body, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      return svc[methods.update](params.id, body);
  },
    remove: async (ctx: RequestContext) => {
      const { params, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      return svc[methods.remove](params.id);
  },
    count: async (ctx: RequestContext) => {
      const { query, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      return svc[methods.count](query);
  },
    increment: async (ctx: RequestContext) => {
      const { params, body, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      return svc[methods.increment](params.id, body);
  },
    bulkCreateWithValidation: async (ctx: RequestContext) => {
      const { body, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const svc = new ServiceClass(serviceAuth) as any;
      // Extract options from body
      const { records, validate, preserveIds, onError } = body as Record<string, any>;
      if (!Array.isArray(records)) {
        throw new Error('Body must contain "records" array');
}
      return svc[methods.bulkCreateWithValidation](records, {
        validate: validate !== undefined ? validate : true,
    preserveIds: preserveIds !== undefined ? preserveIds : false,
    onError: onError || 'throw'
});
}
};
}
/**
 * Generic metadata handler factory
 * Eliminates duplication across 20+ metadata handler files
 */
export function createMetadataHandlers<TService>(
  ServiceClass: new (auth: any) => TService
) {
  return {
    getAll: async (ctx: RequestContext) => {
      const { auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const service = new ServiceClass(serviceAuth) as any;
      return service.getAllMetadata();
  },
    getEntity: async (ctx: RequestContext) => {
      const { auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const service = new ServiceClass(serviceAuth) as any;
      return service.getEntityMetadata();
  },
    getFields: async (ctx: RequestContext) => {
      const { auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const service = new ServiceClass(serviceAuth) as any;
      return service.getFieldsMetadata();
  },
    getField: async (ctx: RequestContext) => {
      const { params, auth } = ctx;
      const serviceAuth = createServiceAuth(auth);
      const service = new ServiceClass(serviceAuth) as any;
      const { fieldName } = params as { fieldName: string };
      return service.getFieldMetadata(fieldName);
}
};
}