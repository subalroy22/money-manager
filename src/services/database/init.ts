/**
 * Database initialization utility
 * 
 * This module provides a simple interface to initialize the database
 * with all necessary tables and seed data.
 */

import { databaseService } from './DatabaseService';
import { migrationRunner } from './migrations';

/**
 * Initialize the database with schema and seed data
 * This should be called when the app starts
 * 
 * Requirements: 1.5, 3.1, 10.4
 */
export async function initializeDatabase(): Promise<void> {
    try {
        // Initialize database connection
        await databaseService.initializeDatabase();

        // Run any pending migrations
        await migrationRunner.runMigrations();

        if (__DEV__) {
            console.log('Database initialization completed successfully');
        }
    } catch (error) {
        if (__DEV__) {
            console.error('Database initialization failed:', error);
        }
        throw error;
    }
}

/**
 * Check database status and migration information
 */
export async function getDatabaseStatus(): Promise<{
    isConnected: boolean;
    needsMigrations: boolean;
    appliedMigrations: Array<{ version: number; name: string; executedAt: string }>;
}> {
    try {
        const isConnected = databaseService.isConnected();
        const needsMigrations = await migrationRunner.needsMigrations();
        const appliedMigrations = await migrationRunner.getAppliedMigrations();

        return {
            isConnected,
            needsMigrations,
            appliedMigrations
        };
    } catch (error) {
        if (__DEV__) {
            console.error('Failed to get database status:', error);
        }
        throw error;
    }
}