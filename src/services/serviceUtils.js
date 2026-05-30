/**
 * Shared utilities for Supabase service layer.
 * Provides consistent RLS/auth error detection and handling.
 */

/**
 * Detects if a Supabase error is an authentication/RLS error.
 * RLS violations return HTTP 403 with code PGRST301 or similar.
 * JWT errors return specific messages.
 */
export const isAuthError = (error) => {
  if (!error) return false;
  // PostgREST RLS violation
  if (error?.code === 'PGRST301') return true;
  // HTTP 401/403 status
  if (error?.status === 401 || error?.status === 403) return true;
  // JWT-related messages
  if (error?.message) {
    const authPatterns = [
      /jwt/i,
      /not authenticated/i,
      /invalid token/i,
      /permission denied/i,
      /row-level security/i,
      /new row violates row-level security/i,
      /no suitable key/i,
      /wrong key type/i,
    ];
    return authPatterns?.some((p) => p?.test(error?.message));
  }
  return false;
};

/**
 * Detects if a Supabase error is schema-related (table/column missing).
 */
export const isSchemaError = (error) => {
  if (!error) return false;
  if (error?.code && typeof error?.code === 'string') {
    const errorClass = error?.code?.substring(0, 2);
    if (errorClass === '42' || errorClass === '08') return true;
    if (errorClass === '23') return false;
  }
  if (error?.message) {
    const schemaErrorPatterns = [
      /relation.*does not exist/i,
      /column.*does not exist/i,
      /function.*does not exist/i,
      /syntax error/i,
      /invalid.*syntax/i,
      /type.*does not exist/i,
      /undefined.*column/i,
      /undefined.*table/i,
      /undefined.*function/i,
    ];
    return schemaErrorPatterns?.some((p) => p?.test(error?.message));
  }
  return false;
};

/**
 * Logs a service error with context, distinguishing auth vs schema vs other errors.
 */
export const logServiceError = (context, error) => {
  if (isAuthError(error)) {
    console.error(`[AUTH ERROR] ${context} - User may not be authenticated or lacks permission:`, error?.message);
  } else if (isSchemaError(error)) {
    console.error(`[SCHEMA ERROR] ${context}:`, error?.message);
  } else {
    console.error(`[SERVICE ERROR] ${context}:`, error?.message || error);
  }
};
