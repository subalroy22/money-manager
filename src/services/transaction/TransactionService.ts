import { databaseService } from '../database/DatabaseService';
import {
    Transaction,
    CreateTransactionRequest,
    UpdateTransactionRequest,
    TransactionFilters,
    TransactionType
} from '../../models';

/**
 * TransactionService handles all transaction-related business logic and database operations.
 * 
 * This service provides:
 * - CRUD operations for transactions
 * - Transaction filtering and search capabilities
 * - Date range queries
 * - Category-based filtering
 * 
 * Requirements: 2.1, 2.2, 2.5, 2.6, 5.1, 5.2, 5.3, 5.4
 */
export class TransactionService {
    private static instance: TransactionService;

    private constructor() { }

    /**
     * Get singleton instance of TransactionService
     */
    public static getInstance(): TransactionService {
        if (!TransactionService.instance) {
            TransactionService.instance = new TransactionService();
        }
        return TransactionService.instance;
    }

    /**
     * Create a new transaction
     * Requirements: 2.1, 2.2
     */
    public async createTransaction(request: CreateTransactionRequest): Promise<Transaction> {
        try {
            // Validate input
            this.validateTransactionRequest(request);

            // Verify category exists
            await this.validateCategoryExists(request.categoryId);

            const sql = `
                INSERT INTO transactions (type, amount, category_id, date, note)
                VALUES (?, ?, ?, ?, ?)
            `;

            const id = await databaseService.getLastInsertId(sql, [
                request.type,
                request.amount,
                request.categoryId,
                request.date,
                request.note || null
            ]);

            // Retrieve the created transaction
            const transaction = await this.getTransactionById(id);
            if (!transaction) {
                throw new Error('Failed to retrieve created transaction');
            }

            return transaction;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to create transaction:', error);
            }

            // Handle constraint violations with user-friendly messages
            if (error instanceof Error && error.message.includes('FOREIGN KEY constraint')) {
                throw new Error('Selected category does not exist');
            }

            throw new Error(`Failed to create transaction: ${error}`);
        }
    }

    /**
     * Get a single transaction by ID
     * Requirements: 2.5
     */
    public async getTransactionById(id: number): Promise<Transaction | null> {
        try {
            const sql = `
                SELECT 
                    t.id,
                    t.type,
                    t.amount,
                    t.category_id as categoryId,
                    c.name as categoryName,
                    t.date,
                    t.note,
                    t.created_at as createdAt,
                    t.updated_at as updatedAt
                FROM transactions t
                JOIN categories c ON t.category_id = c.id
                WHERE t.id = ?
            `;

            const rows = await databaseService.executeQuery(sql, [id]);

            if (rows.length === 0) {
                return null;
            }

            return this.mapRowToTransaction(rows[0]);
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get transaction by ID:', error);
            }
            throw new Error(`Failed to retrieve transaction: ${error}`);
        }
    }

    /**
     * Get transactions with optional filtering
     * Requirements: 5.1, 5.2, 5.3, 5.4
     */
    public async getTransactions(filters?: TransactionFilters): Promise<Transaction[]> {
        try {
            let sql = `
                SELECT 
                    t.id,
                    t.type,
                    t.amount,
                    t.category_id as categoryId,
                    c.name as categoryName,
                    t.date,
                    t.note,
                    t.created_at as createdAt,
                    t.updated_at as updatedAt
                FROM transactions t
                JOIN categories c ON t.category_id = c.id
            `;

            const conditions: string[] = [];
            const params: (string | number)[] = [];

            // Apply filters
            if (filters) {
                if (filters.type) {
                    conditions.push('t.type = ?');
                    params.push(filters.type);
                }

                if (filters.categoryIds && filters.categoryIds.length > 0) {
                    const placeholders = filters.categoryIds.map(() => '?').join(',');
                    conditions.push(`t.category_id IN (${placeholders})`);
                    params.push(...filters.categoryIds);
                }

                if (filters.startDate) {
                    conditions.push('t.date >= ?');
                    params.push(filters.startDate);
                }

                if (filters.endDate) {
                    conditions.push('t.date <= ?');
                    params.push(filters.endDate);
                }
            }

            if (conditions.length > 0) {
                sql += ' WHERE ' + conditions.join(' AND ');
            }

            // Order by date descending (newest first), then by ID for consistency
            sql += ' ORDER BY t.date DESC, t.id DESC';

            const rows = await databaseService.executeQuery(sql, params);

            return rows.map(row => this.mapRowToTransaction(row));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get transactions:', error);
            }
            throw new Error(`Failed to retrieve transactions: ${error}`);
        }
    }

    /**
     * Get transactions within a specific date range
     * Requirements: 5.1
     */
    public async getTransactionsByDateRange(startDate: string, endDate: string): Promise<Transaction[]> {
        return this.getTransactions({
            startDate,
            endDate
        });
    }

    /**
     * Get recent transactions (last N transactions)
     * Requirements: 5.4
     */
    public async getRecentTransactions(limit: number = 10): Promise<Transaction[]> {
        try {
            const sql = `
                SELECT 
                    t.id,
                    t.type,
                    t.amount,
                    t.category_id as categoryId,
                    c.name as categoryName,
                    t.date,
                    t.note,
                    t.created_at as createdAt,
                    t.updated_at as updatedAt
                FROM transactions t
                JOIN categories c ON t.category_id = c.id
                ORDER BY t.date DESC, t.id DESC
                LIMIT ?
            `;

            const rows = await databaseService.executeQuery(sql, [limit]);

            return rows.map(row => this.mapRowToTransaction(row));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get recent transactions:', error);
            }
            throw new Error(`Failed to retrieve recent transactions: ${error}`);
        }
    }

    /**
     * Update an existing transaction
     * Requirements: 2.5
     */
    public async updateTransaction(id: number, request: UpdateTransactionRequest): Promise<Transaction> {
        try {
            // Validate that transaction exists
            const existingTransaction = await this.getTransactionById(id);
            if (!existingTransaction) {
                throw new Error('Transaction not found');
            }

            // Validate input if provided
            if (request.type !== undefined || request.amount !== undefined ||
                request.categoryId !== undefined || request.date !== undefined) {
                this.validateTransactionUpdateRequest(request);
            }

            // Verify category exists if being updated
            if (request.categoryId !== undefined) {
                await this.validateCategoryExists(request.categoryId);
            }

            // Build update query dynamically
            const updates: string[] = [];
            const params: (string | number | null)[] = [];

            if (request.type !== undefined) {
                updates.push('type = ?');
                params.push(request.type);
            }

            if (request.amount !== undefined) {
                updates.push('amount = ?');
                params.push(request.amount);
            }

            if (request.categoryId !== undefined) {
                updates.push('category_id = ?');
                params.push(request.categoryId);
            }

            if (request.date !== undefined) {
                updates.push('date = ?');
                params.push(request.date);
            }

            if (request.note !== undefined) {
                updates.push('note = ?');
                params.push(request.note || null);
            }

            if (updates.length === 0) {
                // No updates requested, return existing transaction
                return existingTransaction;
            }

            // Add updated_at timestamp
            updates.push('updated_at = CURRENT_TIMESTAMP');

            const sql = `UPDATE transactions SET ${updates.join(', ')} WHERE id = ?`;
            params.push(id);

            const affectedRows = await databaseService.executeUpdate(sql, params);

            if (affectedRows === 0) {
                throw new Error('Transaction not found or no changes made');
            }

            // Retrieve and return updated transaction
            const updatedTransaction = await this.getTransactionById(id);
            if (!updatedTransaction) {
                throw new Error('Failed to retrieve updated transaction');
            }

            return updatedTransaction;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to update transaction:', error);
            }

            // Handle constraint violations with user-friendly messages
            if (error instanceof Error && error.message.includes('FOREIGN KEY constraint')) {
                throw new Error('Selected category does not exist');
            }

            throw new Error(`Failed to update transaction: ${error}`);
        }
    }

    /**
     * Delete a transaction
     * Requirements: 2.6
     */
    public async deleteTransaction(id: number): Promise<void> {
        try {
            // Validate that transaction exists
            const existingTransaction = await this.getTransactionById(id);
            if (!existingTransaction) {
                throw new Error('Transaction not found');
            }

            const sql = 'DELETE FROM transactions WHERE id = ?';
            const affectedRows = await databaseService.executeUpdate(sql, [id]);

            if (affectedRows === 0) {
                throw new Error('Transaction not found');
            }
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to delete transaction:', error);
            }
            throw new Error(`Failed to delete transaction: ${error}`);
        }
    }

    /**
     * Get transaction count for a specific category
     * Used for category usage validation
     */
    public async getTransactionCountByCategory(categoryId: number): Promise<number> {
        try {
            const sql = 'SELECT COUNT(*) as count FROM transactions WHERE category_id = ?';
            const rows = await databaseService.executeQuery(sql, [categoryId]);

            return rows[0]?.count as number || 0;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get transaction count by category:', error);
            }
            throw new Error(`Failed to get transaction count: ${error}`);
        }
    }

    /**
     * Get total amounts by type for a date range
     * Used for dashboard and reports
     */
    public async getTotalsByType(startDate?: string, endDate?: string): Promise<{ income: number; expense: number }> {
        try {
            let sql = `
                SELECT 
                    type,
                    SUM(amount) as total
                FROM transactions
            `;
            const params: string[] = [];

            const conditions: string[] = [];
            if (startDate) {
                conditions.push('date >= ?');
                params.push(startDate);
            }
            if (endDate) {
                conditions.push('date <= ?');
                params.push(endDate);
            }

            if (conditions.length > 0) {
                sql += ' WHERE ' + conditions.join(' AND ');
            }

            sql += ' GROUP BY type';

            const rows = await databaseService.executeQuery(sql, params);

            let income = 0;
            let expense = 0;

            rows.forEach(row => {
                const total = row.total as number || 0;
                if (row.type === 'income') {
                    income = total;
                } else if (row.type === 'expense') {
                    expense = total;
                }
            });

            return { income, expense };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get totals by type:', error);
            }
            throw new Error(`Failed to get totals by type: ${error}`);
        }
    }

    /**
     * Map database row to Transaction object
     */
    private mapRowToTransaction(row: any): Transaction {
        const transaction: Transaction = {
            id: row.id as number,
            type: row.type as TransactionType,
            amount: row.amount as number,
            categoryId: row.categoryId as number,
            categoryName: row.categoryName as string,
            date: row.date as string,
            createdAt: row.createdAt as string,
            updatedAt: row.updatedAt as string
        };

        // Only add note if it exists and is not null
        if (row.note) {
            transaction.note = row.note as string;
        }

        return transaction;
    }

    /**
     * Validate transaction creation request
     */
    private validateTransactionRequest(request: CreateTransactionRequest): void {
        if (!request.type || !['income', 'expense'].includes(request.type)) {
            throw new Error('Transaction type must be either "income" or "expense"');
        }

        if (typeof request.amount !== 'number' || request.amount <= 0) {
            throw new Error('Amount must be a positive number');
        }

        if (!Number.isInteger(request.categoryId) || request.categoryId <= 0) {
            throw new Error('Category ID must be a positive integer');
        }

        if (!request.date || typeof request.date !== 'string') {
            throw new Error('Date is required and must be a string');
        }

        // Validate date format (basic ISO date check)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(request.date)) {
            throw new Error('Date must be in YYYY-MM-DD format');
        }

        // Validate note if provided
        if (request.note !== undefined && request.note !== null) {
            if (typeof request.note !== 'string') {
                throw new Error('Note must be a string');
            }
            if (request.note.length > 500) {
                throw new Error('Note cannot exceed 500 characters');
            }
        }
    }

    /**
     * Validate transaction update request
     */
    private validateTransactionUpdateRequest(request: UpdateTransactionRequest): void {
        if (request.type !== undefined && !['income', 'expense'].includes(request.type)) {
            throw new Error('Transaction type must be either "income" or "expense"');
        }

        if (request.amount !== undefined && (typeof request.amount !== 'number' || request.amount <= 0)) {
            throw new Error('Amount must be a positive number');
        }

        if (request.categoryId !== undefined && (!Number.isInteger(request.categoryId) || request.categoryId <= 0)) {
            throw new Error('Category ID must be a positive integer');
        }

        if (request.date !== undefined) {
            if (!request.date || typeof request.date !== 'string') {
                throw new Error('Date must be a string');
            }
            // Validate date format (basic ISO date check)
            if (!/^\d{4}-\d{2}-\d{2}$/.test(request.date)) {
                throw new Error('Date must be in YYYY-MM-DD format');
            }
        }

        // Validate note if provided
        if (request.note !== undefined && request.note !== null) {
            if (typeof request.note !== 'string') {
                throw new Error('Note must be a string');
            }
            if (request.note.length > 500) {
                throw new Error('Note cannot exceed 500 characters');
            }
        }
    }

    /**
     * Validate that a category exists
     */
    private async validateCategoryExists(categoryId: number): Promise<void> {
        const sql = 'SELECT COUNT(*) as count FROM categories WHERE id = ?';
        const rows = await databaseService.executeQuery(sql, [categoryId]);

        const count = rows[0]?.count as number || 0;
        if (count === 0) {
            throw new Error('Category does not exist');
        }
    }
}

// Export singleton instance
export const transactionService = TransactionService.getInstance();