interface PgErrorLike {
  code?: string;
  constraint?: string;
  detail?: string;
}

export const PG_ERROR_CODES = {
  UNIQUE_VIOLATION: '23505',
  FOREIGN_KEY_VIOLATION: '23503',
  CHECK_VIOLATION: '23514',
  INVALID_TEXT_REPRESENTATION: '22P02'
} as const;

/**
 * Narrows an unknown thrown value to a PostgreSQL error shape when `code` is present.
 */
export function asPgError(err: unknown): PgErrorLike | null {
  if (typeof err !== 'object' || err === null || !('code' in err)) {
    return null;
  }
  return err as PgErrorLike;
}

/**
 * Returns true if the error represents a PostgreSQL unique constraint violation.
 */
export function isUniqueViolation(err: unknown, constraintName?: string): boolean {
  const pgErr = asPgError(err);
  if (!pgErr || pgErr.code !== PG_ERROR_CODES.UNIQUE_VIOLATION) {
    return false;
  }
  return constraintName ? pgErr.constraint === constraintName : true;
}

/**
 * Returns true if the error indicates an invalid UUID or scalar input syntax in PostgreSQL.
 */
export function isInvalidSyntaxError(err: unknown): boolean {
  const pgErr = asPgError(err);
  return pgErr?.code === PG_ERROR_CODES.INVALID_TEXT_REPRESENTATION;
}
