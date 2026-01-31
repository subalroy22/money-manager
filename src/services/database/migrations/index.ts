/**
 * Database migration system for Money Manager
 * 
 * This module provides a structured approach to database schema changes
 * with version tracking and rollback safety.
 */

import { databaseService } from '../DatabaseService';
import { TransactionStatement } from '../types';

export interface Migration {
    version: number;
    name: string;
    up: TransactionStatement[];
    down?: TransactionStatement[];
}

/**
 * All database migrations in chronological order
 * Each migration must have a unique version number
 */
export const migrations: Migration[] = [
    {
        version: 1,
        name: 'initial_schema',
        up: [
            // Create categories table first (referenced by transactions and budgets)
            {
                sql: `
          CREATE TABLE categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
            is_default BOOLEAN NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `
            },
            // Create transactions table with foreign key to categories
            {
                sql: `
          CREATE TABLE transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
            amount REAL NOT NULL CHECK (amount > 0),
            category_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            note TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories (id)
          );
        `
            },
            // Create budgets table with foreign key to categories
            {
                sql: `
          CREATE TABLE budgets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category_id INTEGER NOT NULL UNIQUE,
            monthly_limit REAL NOT NULL CHECK (monthly_limit > 0),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories (id)
          );
        `
            },
            // Create indexes for better query performance
            {
                sql: `CREATE INDEX idx_transactions_date ON transactions (date);`
            },
            {
                sql: `CREATE INDEX idx_transactions_category ON transactions (category_id);`
            },
            {
                sql: `CREATE INDEX idx_transactions_type ON transactions (type);`
            },
            {
                sql: `CREATE INDEX idx_categories_type ON categories (type);`
            }
        ],
        down: [
            { sql: 'DROP INDEX IF EXISTS idx_categories_type;' },
            { sql: 'DROP INDEX IF EXISTS idx_transactions_type;' },
            { sql: 'DROP INDEX IF EXISTS idx_transactions_category;' },
            { sql: 'DROP INDEX IF EXISTS idx_transactions_date;' },
            { sql: 'DROP TABLE IF EXISTS budgets;' },
            { sql: 'DROP TABLE IF EXISTS transactions;' },
            { sql: 'DROP TABLE IF EXISTS categories;' }
        ]
    }
];

/**
 * Default categories to seed the database
 */
export const defaultCategories = [
    // Income categories
    { name: 'Salary', type: 'income' as const, isDefault: true },
    { name: 'Freelance', type: 'income' as const, isDefault: true },
    { name: 'Investment', type: 'income' as const, isDefault: true },
    { name: 'Gift', type: 'income' as const, isDefault: true },
    { name: 'Other Income', type: 'income' as const, isDefault: true },

    // Expense categories
    { name: 'Food & Dining', type: 'expense' as const, isDefault: true },
    { name: 'Transportation', type: 'expense' as const, isDefault: true },
    { name: 'Shopping', type: 'expense' as const, isDefault: true },
    { name: 'Entertainment', type: 'expense' as const, isDefault: true },
    { name: 'Bills & Utilities', type: 'expense' as const, isDefault: true },
    { name: 'Healthcare', type: 'expense' as const, isDefault: true },
    { name: 'Education', type: 'expense' as const, isDefault: true },
    { name: 'Travel', type: 'expense' as const, isDefault: true },
    { name: 'Home & Garden', type: 'expense' as const, isDefault: true },
    { name: 'Other Expense', type: 'expense' as const, isDefault: true }
];

/**
 * Migration runner class that handles database schema updates
 */
export class MigrationRunner {
    private static instance: MigrationRunner;

    private constructor() { }

    public static getInstance(): MigrationRunner {
        if (!MigrationRunner.instance) {
            MigrationRunner.instance = new MigrationRunner();
        }
        return MigrationRunner.instance;
    }

    /**
     * Run all pending migrations
     * Requirements: 10.4
     */
    public async runMigrations(): Promise<void> {
        try {
            // Ensure database is initialized
            await databaseService.initializeDatabase();

            // Create migrations table if it doesn't exist
            await this.ensureMigrationsTable();

            // Get current database version
            const currentVersion = await this.getCurrentVersion();

            // Find migrations to run
            const pendingMigrations = migrations.filter(m => m.version > currentVersion);

            if (pendingMigrations.length === 0) {
                if (__DEV__) {
                    console.log('Database is up to date');
                }
                return;
            }

            if (__DEV__) {
                console.log(`Running ${pendingMigrations.length} pending migrations`);
            }

            // Run migrations in order
            for (const migration of pendingMigrations) {
                await this.runMigration(migration);
            }

            // Seed default categories if this is the initial migration
            if (currentVersion === 0) {
                await this.seedDefaultCategories();
            }

            if (__DEV__) {
                console.log('All migrations completed successfully');
            }
        } catch (error) {
            if (__DEV__) {
                console.error('Migration failed:', error);
            }
            throw error;
        }
    }

    /**
     * Run a single migration
     */
    private async runMigration(migration: Migration): Promise<void> {
        if (__DEV__) {
            console.log(`Running migration ${migration.version}: ${migration.name}`);
        }

        try {
            // Execute migration statements one by one
            for (const statement of migration.up) {
                await databaseService.executeUpdate(statement.sql, statement.params || []);
            }

            // Record migration
            await databaseService.executeUpdate(
                'INSERT INTO migrations (version, name) VALUES (?, ?)',
                [migration.version, migration.name]
            );

            if (__DEV__) {
                console.log(`Migration ${migration.version} completed successfully`);
            }
        } catch (error) {
            if (__DEV__) {
                console.error(`Migration ${migration.version} failed:`, error);
            }
            throw new Error(`Migration ${migration.version} (${migration.name}) failed: ${error}`);
        }
    }

    /**
     * Seed default categories into the database
     */
    private async seedDefaultCategories(): Promise<void> {
        if (__DEV__) {
            console.log('Seeding default categories');
        }

        try {
            for (const category of defaultCategories) {
                await databaseService.executeUpdate(
                    'INSERT INTO categories (name, type, is_default) VALUES (?, ?, ?)',
                    [category.name, category.type, category.isDefault ? 1 : 0]
                );
            }

            if (__DEV__) {
                console.log(`Seeded ${defaultCategories.length} default categories`);
            }
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to seed default categories:', error);
            }
            throw new Error(`Failed to seed default categories: ${error}`);
        }
    }

    /**
     * Ensure migrations table exists
     */
    private async ensureMigrationsTable(): Promise<void> {
        const createMigrationsTable = `
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        version INTEGER NOT NULL UNIQUE,
        name TEXT NOT NULL,
        executed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `;

        await databaseService.executeUpdate(createMigrationsTable);
    }

    /**
     * Get current database version
     */
    private async getCurrentVersion(): Promise<number> {
        try {
            const result = await databaseService.executeQuery(
                'SELECT MAX(version) as version FROM migrations'
            );
            return (result[0]?.version as number) || 0;
        } catch {
            // If migrations table doesn't exist or query fails, assume version 0
            return 0;
        }
    }

    /**
     * Get list of applied migrations
     */
    public async getAppliedMigrations(): Promise<Array<{ version: number; name: string; executedAt: string }>> {
        try {
            const result = await databaseService.executeQuery(
                'SELECT version, name, executed_at as executedAt FROM migrations ORDER BY version'
            );
            return result as Array<{ version: number; name: string; executedAt: string }>;
        } catch {
            return [];
        }
    }

    /**
     * Check if database needs migrations
     */
    public async needsMigrations(): Promise<boolean> {
        const currentVersion = await this.getCurrentVersion();
        const latestVersion = Math.max(...migrations.map(m => m.version));
        return currentVersion < latestVersion;
    }
}

// Export singleton instance
export const migrationRunner = MigrationRunner.getInstance();