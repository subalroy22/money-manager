/**
 * Database service exports
 * 
 * This module provides a centralized export point for all database-related
 * functionality including the main service, migrations, and initialization.
 */

// Main database service
export { DatabaseService, databaseService } from './DatabaseService';

// Migration system
export { MigrationRunner, migrationRunner, migrations, defaultCategories } from './migrations';
export type { Migration } from './migrations';

// Database initialization
export { initializeDatabase, getDatabaseStatus } from './init';

// Types
export type {
    DatabaseRow,
    QueryResult,
    MigrationRecord,
    QueryParams,
    TransactionStatement
} from './types';