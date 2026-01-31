import * as SQLite from 'expo-sqlite';
import { DatabaseError } from '../../models';
import { DatabaseRow, QueryParams, TransactionStatement } from './types';

/**
 * DatabaseService handles all SQLite operations and database management
 * for the Money Manager application.
 * 
 * This service provides:
 * - Database initialization and connection management
 * - Query execution with error handling
 * - Migration system support
 * - Transaction support for data integrity
 */
export class DatabaseService {
    private static instance: DatabaseService;
    private db: SQLite.SQLiteDatabase | null = null;
    private readonly dbName = 'money_manager.db';

    private constructor() { }

    /**
     * Get singleton instance of DatabaseService
     */
    public static getInstance(): DatabaseService {
        if (!DatabaseService.instance) {
            DatabaseService.instance = new DatabaseService();
        }
        return DatabaseService.instance;
    }

    /**
     * Initialize the database connection and create tables if needed
     * Requirements: 1.1, 1.5
     */
    public async initializeDatabase(): Promise<void> {
        try {
            if (this.db) {
                return; // Already initialized
            }

            // Open database connection
            this.db = await SQLite.openDatabaseAsync(this.dbName);

            // Enable foreign key constraints
            await this.db.execAsync('PRAGMA foreign_keys = ON;');

            if (__DEV__) {
                console.log('Database initialized successfully');
            }
        } catch (error) {
            const dbError = this.createDatabaseError(
                'Failed to initialize database',
                error
            );
            if (__DEV__) {
                console.error('Database initialization error:', dbError);
            }
            throw dbError;
        }
    }

    /**
     * Execute a SELECT query and return results
     * Requirements: 1.1
     */
    public async executeQuery(sql: string, params: QueryParams = []): Promise<DatabaseRow[]> {
        try {
            await this.ensureConnection();

            const result = await this.db!.getAllAsync(sql, params);
            return result as DatabaseRow[];
        } catch (error) {
            const dbError = this.createDatabaseError(
                `Query execution failed: ${sql}`,
                error
            );
            if (__DEV__) {
                console.error('Query execution error:', dbError);
            }
            throw dbError;
        }
    }

    /**
     * Execute an INSERT, UPDATE, or DELETE query and return affected rows count
     * Requirements: 1.1
     */
    public async executeUpdate(sql: string, params: QueryParams = []): Promise<number> {
        try {
            await this.ensureConnection();

            const result = await this.db!.runAsync(sql, params);
            return result.changes;
        } catch (error) {
            const dbError = this.createDatabaseError(
                `Update execution failed: ${sql}`,
                error
            );
            if (__DEV__) {
                console.error('Update execution error:', dbError);
            }
            throw dbError;
        }
    }

    /**
     * Execute multiple SQL statements in a transaction
     * Requirements: 1.1, 10.4
     */
    public async executeTransaction(statements: TransactionStatement[]): Promise<void> {
        try {
            await this.ensureConnection();

            await this.db!.withTransactionAsync(async () => {
                for (const statement of statements) {
                    await this.db!.runAsync(statement.sql, statement.params || []);
                }
            });
        } catch (error) {
            const dbError = this.createDatabaseError(
                'Transaction execution failed',
                error
            );
            if (__DEV__) {
                console.error('Transaction execution error:', dbError);
            }
            throw dbError;
        }
    }

    /**
     * Get the last inserted row ID
     * Requirements: 1.1
     */
    public async getLastInsertId(sql: string, params: QueryParams = []): Promise<number> {
        try {
            await this.ensureConnection();

            const result = await this.db!.runAsync(sql, params);
            return result.lastInsertRowId;
        } catch (error) {
            const dbError = this.createDatabaseError(
                `Insert execution failed: ${sql}`,
                error
            );
            if (__DEV__) {
                console.error('Insert execution error:', dbError);
            }
            throw dbError;
        }
    }

    /**
     * Run database migrations using the migration system
     * Requirements: 10.4
     */
    public async runMigrations(): Promise<void> {
        try {
            await this.ensureConnection();

            // Import migration runner dynamically to avoid circular dependencies
            const { migrationRunner } = await import('./migrations');
            await migrationRunner.runMigrations();
        } catch (error) {
            const dbError = this.createDatabaseError(
                'Migration execution failed',
                error
            );
            if (__DEV__) {
                console.error('Migration error:', dbError);
            }
            throw dbError;
        }
    }

    /**
     * Check if database connection is established
     */
    public isConnected(): boolean {
        return this.db !== null;
    }

    /**
     * Close database connection
     */
    public async closeConnection(): Promise<void> {
        try {
            if (this.db) {
                await this.db.closeAsync();
                this.db = null;
                if (__DEV__) {
                    console.log('Database connection closed');
                }
            }
        } catch (error) {
            if (__DEV__) {
                console.error('Error closing database connection:', error);
            }
        }
    }

    /**
     * Ensure database connection is established
     */
    private async ensureConnection(): Promise<void> {
        if (!this.db) {
            await this.initializeDatabase();
        }
    }

    /**
     * Create a standardized database error
     */
    private createDatabaseError(message: string, originalError: unknown): DatabaseError {
        const error = new Error(message) as DatabaseError;
        error.name = 'DatabaseError';

        if (originalError && typeof originalError === 'object') {
            const err = originalError as Record<string, unknown>;
            error.message = `${message}: ${err.message || originalError}`;

            if (err.stack && typeof err.stack === 'string') {
                error.stack = err.stack;
            }

            // Extract SQLite error codes if available
            if (err.code && typeof err.code === 'string') {
                error.code = err.code;
            }

            // Extract constraint information for foreign key violations
            if (err.message && typeof err.message === 'string') {
                if (err.message.includes('FOREIGN KEY constraint')) {
                    error.constraint = 'FOREIGN_KEY';
                } else if (err.message.includes('UNIQUE constraint')) {
                    error.constraint = 'UNIQUE';
                }
            }
        }

        return error;
    }
}

// Export singleton instance
export const databaseService = DatabaseService.getInstance();