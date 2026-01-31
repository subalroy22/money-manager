/**
 * Database-specific types for type-safe query operations
 */

// Generic database row type
export type DatabaseRow = Record<string, string | number | boolean | null>;

// Query result types
export interface QueryResult<T = DatabaseRow> {
    rows: T[];
}

// Migration record type
export interface MigrationRecord {
    id: number;
    version: number;
    name: string;
    executed_at: string;
}

// Database operation parameters
export type QueryParams = (string | number | boolean | null)[];

// Transaction statement
export interface TransactionStatement {
    sql: string;
    params?: QueryParams;
}