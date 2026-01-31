/**
 * Migration verification utility
 * 
 * This module provides utilities to verify that migrations have been
 * applied correctly and the database schema is as expected.
 */

import { databaseService } from '../DatabaseService';

/**
 * Verify that all expected tables exist with correct schema
 */
export async function verifyDatabaseSchema(): Promise<{
    isValid: boolean;
    errors: string[];
    tables: string[];
}> {
    const errors: string[] = [];
    const tables: string[] = [];

    try {
        // Get list of all tables
        const tableResult = await databaseService.executeQuery(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        );

        const existingTables = tableResult.map(row => row.name as string);
        tables.push(...existingTables);

        // Expected tables
        const expectedTables = ['migrations', 'categories', 'transactions', 'budgets'];

        // Check if all expected tables exist
        for (const expectedTable of expectedTables) {
            if (!existingTables.includes(expectedTable)) {
                errors.push(`Missing table: ${expectedTable}`);
            }
        }

        // Verify categories table structure
        if (existingTables.includes('categories')) {
            const categoryColumns = await databaseService.executeQuery(
                "PRAGMA table_info(categories)"
            );

            const expectedCategoryColumns = ['id', 'name', 'type', 'is_default', 'created_at'];
            const actualCategoryColumns = categoryColumns.map(col => col.name as string);

            for (const expectedCol of expectedCategoryColumns) {
                if (!actualCategoryColumns.includes(expectedCol)) {
                    errors.push(`Missing column in categories table: ${expectedCol}`);
                }
            }
        }

        // Verify transactions table structure
        if (existingTables.includes('transactions')) {
            const transactionColumns = await databaseService.executeQuery(
                "PRAGMA table_info(transactions)"
            );

            const expectedTransactionColumns = ['id', 'type', 'amount', 'category_id', 'date', 'note', 'created_at', 'updated_at'];
            const actualTransactionColumns = transactionColumns.map(col => col.name as string);

            for (const expectedCol of expectedTransactionColumns) {
                if (!actualTransactionColumns.includes(expectedCol)) {
                    errors.push(`Missing column in transactions table: ${expectedCol}`);
                }
            }
        }

        // Verify budgets table structure
        if (existingTables.includes('budgets')) {
            const budgetColumns = await databaseService.executeQuery(
                "PRAGMA table_info(budgets)"
            );

            const expectedBudgetColumns = ['id', 'category_id', 'monthly_limit', 'created_at', 'updated_at'];
            const actualBudgetColumns = budgetColumns.map(col => col.name as string);

            for (const expectedCol of expectedBudgetColumns) {
                if (!actualBudgetColumns.includes(expectedCol)) {
                    errors.push(`Missing column in budgets table: ${expectedCol}`);
                }
            }
        }

        // Verify foreign key constraints are enabled
        const foreignKeyResult = await databaseService.executeQuery('PRAGMA foreign_keys');
        const foreignKeysEnabled = foreignKeyResult[0]?.foreign_keys === 1;

        if (!foreignKeysEnabled) {
            errors.push('Foreign key constraints are not enabled');
        }

        // Check if default categories were seeded
        if (existingTables.includes('categories')) {
            const categoryCount = await databaseService.executeQuery(
                'SELECT COUNT(*) as count FROM categories WHERE is_default = 1'
            );

            const defaultCategoryCount = categoryCount[0]?.count as number;
            if (defaultCategoryCount === 0) {
                errors.push('No default categories found - seeding may have failed');
            }
        }

        return {
            isValid: errors.length === 0,
            errors,
            tables
        };
    } catch (error) {
        errors.push(`Schema verification failed: ${error}`);
        return {
            isValid: false,
            errors,
            tables
        };
    }
}

/**
 * Get detailed information about the current database state
 */
export async function getDatabaseInfo(): Promise<{
    tables: Array<{ name: string; sql: string }>;
    indexes: Array<{ name: string; table: string; sql: string }>;
    categoryCount: number;
    defaultCategoryCount: number;
}> {
    try {
        // Get all tables with their creation SQL
        const tablesResult = await databaseService.executeQuery(
            "SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        );

        const tables = tablesResult.map(row => ({
            name: row.name as string,
            sql: row.sql as string
        }));

        // Get all indexes
        const indexesResult = await databaseService.executeQuery(
            "SELECT name, tbl_name as table_name, sql FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'"
        );

        const indexes = indexesResult.map(row => ({
            name: row.name as string,
            table: row.table_name as string,
            sql: row.sql as string || 'AUTO INDEX'
        }));

        // Get category counts
        let categoryCount = 0;
        let defaultCategoryCount = 0;

        try {
            const categoryCountResult = await databaseService.executeQuery(
                'SELECT COUNT(*) as count FROM categories'
            );
            categoryCount = categoryCountResult[0]?.count as number || 0;

            const defaultCategoryCountResult = await databaseService.executeQuery(
                'SELECT COUNT(*) as count FROM categories WHERE is_default = 1'
            );
            defaultCategoryCount = defaultCategoryCountResult[0]?.count as number || 0;
        } catch {
            // Categories table might not exist yet
        }

        return {
            tables,
            indexes,
            categoryCount,
            defaultCategoryCount
        };
    } catch (error) {
        throw new Error(`Failed to get database info: ${error}`);
    }
}