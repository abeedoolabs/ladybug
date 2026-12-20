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
 * Standard error codes for consistent API responses
 */
export const ErrorCodes = {
  // Client errors (4xx)
  VALIDATION_ERROR: 'VALIDATION_ERROR',
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    NOT_FOUND: 'NOT_FOUND',
    CONFLICT: 'CONFLICT',
    UNPROCESSABLE_ENTITY: 'UNPROCESSABLE_ENTITY',
  // Server errors (5xx)
  INTERNAL_ERROR: 'INTERNAL_ERROR',
    SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  // Business logic errors
  BUSINESS_RULE_VIOLATION: 'BUSINESS_RULE_VIOLATION',
    OWNER_REQUIRED: 'OWNER_REQUIRED',
    INVALID_OPERATION: 'INVALID_OPERATION'
} as const;
export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
/**
 * Standard application error with consistent structure
 */
export class AppError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: any;
  constructor(
    message: string,
    status: number,
    code: ErrorCode,
    details?: any
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
}
}
/**
 * Utility functions for creating standard errors
 */
export const createError = {
  validation: (message: string, details?: any) =>
    new AppError(message, 400, ErrorCodes.VALIDATION_ERROR, details),
    unauthorized: (message = 'Authentication required') =>
    new AppError(message, 401, ErrorCodes.UNAUTHORIZED),
    forbidden: (message = 'Access denied') =>
    new AppError(message, 403, ErrorCodes.FORBIDDEN),
    notFound: (message = 'Resource not found') =>
    new AppError(message, 404, ErrorCodes.NOT_FOUND),
    conflict: (message: string, details?: any) =>
    new AppError(message, 409, ErrorCodes.CONFLICT, details),
    unprocessableEntity: (message: string, details?: any) =>
    new AppError(message, 422, ErrorCodes.UNPROCESSABLE_ENTITY, details),
    internal: (message = 'Internal server error') =>
    new AppError(message, 500, ErrorCodes.INTERNAL_ERROR),
    serviceUnavailable: (message = 'Service temporarily unavailable') =>
    new AppError(message, 503, ErrorCodes.SERVICE_UNAVAILABLE),
    businessRule: (message: string, details?: any) =>
    new AppError(message, 400, ErrorCodes.BUSINESS_RULE_VIOLATION, details),
    ownerRequired: (message = 'Owner ID is required') =>
    new AppError(message, 400, ErrorCodes.OWNER_REQUIRED),
    invalidOperation: (message: string, details?: any) =>
    new AppError(message, 400, ErrorCodes.INVALID_OPERATION, details)
};
/**
 * Check if an error is an AppError
 */
export function isAppError(error: any): error is AppError {
  return error instanceof AppError;
}
/**
 * Extract error information for API responses
 */
export function formatError(error: any): { message: string; code: string; details?: any } {
  if (isAppError(error)) {
    return {
      message: error.message,
    code: error.code,
    details: error.details
};
}
  // Handle legacy error objects with status property
  if (error instanceof Error && (error as any).status) {
    const status = (error as any).status;
    switch (status) {
      case 401:
        return { message: error.message || 'Authentication required', code: ErrorCodes.UNAUTHORIZED };
      case 403:
        return { message: error.message || 'Access denied', code: ErrorCodes.FORBIDDEN };
      case 404:
        return { message: error.message || 'Resource not found', code: ErrorCodes.NOT_FOUND };
      case 409:
        return { message: error.message, code: ErrorCodes.CONFLICT };
      case 422:
        return { message: error.message, code: ErrorCodes.UNPROCESSABLE_ENTITY };
      default:
        return { message: error.message || 'Internal server error', code: ErrorCodes.INTERNAL_ERROR };
}
}
  // Mongo duplicate key -> 409, with the FIELD names but never the values.
  //
  // Without this an E11000 is an ordinary Error with no `status`, matches none of the
  // string checks below, and falls through to INTERNAL_ERROR — so a unique-index
  // collision returned 500 and echoed the driver's message verbatim:
  //
  //   E11000 duplicate key error collection: <db>.<coll> index: orgId_1_shareId_1
  //   dup key: { orgId: "...", shareId: "<the colliding value>" }
  //
  // That is the wrong status and an information leak in one response. It discloses the
  // database name, the collection, the index definition, and the colliding VALUES — and
  // the colliding value is by definition something the caller just tried to use, on a
  // field unique enough to be worth protecting. A unique index on `email` leaks an
  // address; one on a share token leaks the token.
  //
  // keyPattern carries the field names and is safe to report; keyValue carries the data
  // and is not. Everything needed for this was already here: createError.conflict()
  // above, and `err.code === 11000` in middleware/idempotency.ts.
  if (error && (error as any).code === 11000) {
    const dup = (error as any).keyPattern ?? (error as any).keyValue ?? {};
    const fields = Object.keys(dup);
    return {
      message: fields.length
        ? `A record with this ${fields.join(' + ')} already exists`
        : 'A record with these values already exists',
    code: ErrorCodes.CONFLICT,
      // Field names only, so a client can mark the right input without the response
      // repeating the value back.
      details: fields.length ? { fields } : undefined
};
}
  // Handle standard Error objects
  if (error instanceof Error) {
    // Check for specific error messages that indicate error types
    if (error.message === 'UNAUTHORIZED') {
      return { message: 'Authentication required', code: ErrorCodes.UNAUTHORIZED };
}
    if (error.message === 'FORBIDDEN') {
      return { message: 'Access denied', code: ErrorCodes.FORBIDDEN };
}
    if (error.message === 'OWNER_REQUIRED') {
      return { message: 'Owner ID is required', code: ErrorCodes.OWNER_REQUIRED };
}
    return { message: error.message, code: ErrorCodes.INTERNAL_ERROR };
}
  // Fallback for unknown error types
  return {
    message: 'Internal server error',
    code: ErrorCodes.INTERNAL_ERROR
};
}