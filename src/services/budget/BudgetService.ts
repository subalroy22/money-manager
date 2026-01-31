import { databaseService } from '../database/DatabaseService';
import {
    Budget,
    BudgetUsage,
    CreateBudgetRequest,
    UpdateBudgetRequest
} from '../../models';

/**
 * BudgetService handles all budget-related business logic and database operations.
 * 
 * This service provides:
 * - CRUD operations for budgets
 * - Budget usage calculations
 * - Monthly budget tracking
 * - Over-budget detection
 * 
 * Requirements: 6.1, 6.2, 6.4, 6.5, 6.6
 */
export class BudgetService {
    private static instance: BudgetService;

    private constructor() { }

    /**
     * Get singleton instance of BudgetService
     */
    public static getInstance(): BudgetService {
        if (!BudgetService.instance) {
            BudgetService.instance = new BudgetService();
        }
        return BudgetService.instance;
    }

    /**
     * Get all budgets with category information
     * Requirements: 6.2
     */
    public async getBudgets(): Promise<Budget[]> {
        try {
            const sql = `
                SELECT 
                    b.id,
                    b.category_id as categoryId,
                    c.name as categoryName,
                    b.monthly_limit as monthlyLimit,
                    b.created_at as createdAt,
                    b.updated_at as updatedAt
                FROM budgets b
                JOIN categories c ON b.category_id = c.id
                ORDER BY c.name ASC
            `;

            const rows = await databaseService.executeQuery(sql);

            return rows.map(row => ({
                id: row.id as number,
                categoryId: row.categoryId as number,
                categoryName: row.categoryName as string,
                monthlyLimit: row.monthlyLimit as number,
                createdAt: row.createdAt as string,
                updatedAt: row.updatedAt as string
            }));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get budgets:', error);
            }
            throw new Error(`Failed to retrieve budgets: ${error}`);
        }
    }

    /**
     * Get a single budget by ID
     * Requirements: 6.2
     */
    public async getBudgetById(id: number): Promise<Budget | null> {
        try {
            const sql = `
                SELECT 
                    b.id,
                    b.category_id as categoryId,
                    c.name as categoryName,
                    b.monthly_limit as monthlyLimit,
                    b.created_at as createdAt,
                    b.updated_at as updatedAt
                FROM budgets b
                JOIN categories c ON b.category_id = c.id
                WHERE b.id = ?
            `;

            const rows = await databaseService.executeQuery(sql, [id]);

            if (rows.length === 0) {
                return null;
            }

            const row = rows[0];
            return {
                id: row.id as number,
                categoryId: row.categoryId as number,
                categoryName: row.categoryName as string,
                monthlyLimit: row.monthlyLimit as number,
                createdAt: row.createdAt as string,
                updatedAt: row.updatedAt as string
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get budget by ID:', error);
            }
            throw new Error(`Failed to retrieve budget: ${error}`);
        }
    }

    /**
     * Create a new budget
     * Requirements: 6.1
     */
    public async createBudget(request: CreateBudgetRequest): Promise<Budget> {
        try {
            // Validate input
            this.validateBudgetRequest(request);

            // Verify category exists and is an expense category
            await this.validateCategoryForBudget(request.categoryId);

            // Check if budget already exists for this category
            await this.validateNoDuplicateBudget(request.categoryId);

            const sql = `
                INSERT INTO budgets (category_id, monthly_limit)
                VALUES (?, ?)
            `;

            const id = await databaseService.getLastInsertId(sql, [
                request.categoryId,
                request.monthlyLimit
            ]);

            // Retrieve the created budget
            const budget = await this.getBudgetById(id);
            if (!budget) {
                throw new Error('Failed to retrieve created budget');
            }

            return budget;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to create budget:', error);
            }

            // Handle constraint violations with user-friendly messages
            if (error instanceof Error && error.message.includes('UNIQUE constraint')) {
                throw new Error('A budget already exists for this category');
            }

            if (error instanceof Error && error.message.includes('FOREIGN KEY constraint')) {
                throw new Error('Selected category does not exist');
            }

            throw new Error(`Failed to create budget: ${error}`);
        }
    }

    /**
     * Update an existing budget
     * Requirements: 6.5
     */
    public async updateBudget(id: number, request: UpdateBudgetRequest): Promise<Budget> {
        try {
            // Validate that budget exists
            const existingBudget = await this.getBudgetById(id);
            if (!existingBudget) {
                throw new Error('Budget not found');
            }

            // Validate input if monthly limit is being updated
            if (request.monthlyLimit !== undefined) {
                this.validateMonthlyLimit(request.monthlyLimit);
            }

            // Build update query dynamically
            const updates: string[] = [];
            const params: number[] = [];

            if (request.monthlyLimit !== undefined) {
                updates.push('monthly_limit = ?');
                params.push(request.monthlyLimit);
            }

            if (updates.length === 0) {
                // No updates requested, return existing budget
                return existingBudget;
            }

            // Add updated_at timestamp
            updates.push('updated_at = CURRENT_TIMESTAMP');

            const sql = `UPDATE budgets SET ${updates.join(', ')} WHERE id = ?`;
            params.push(id);

            const affectedRows = await databaseService.executeUpdate(sql, params);

            if (affectedRows === 0) {
                throw new Error('Budget not found or no changes made');
            }

            // Retrieve and return updated budget
            const updatedBudget = await this.getBudgetById(id);
            if (!updatedBudget) {
                throw new Error('Failed to retrieve updated budget');
            }

            return updatedBudget;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to update budget:', error);
            }
            throw new Error(`Failed to update budget: ${error}`);
        }
    }

    /**
     * Delete a budget
     * Requirements: 6.5
     */
    public async deleteBudget(id: number): Promise<void> {
        try {
            // Validate that budget exists
            const existingBudget = await this.getBudgetById(id);
            if (!existingBudget) {
                throw new Error('Budget not found');
            }

            const sql = 'DELETE FROM budgets WHERE id = ?';
            const affectedRows = await databaseService.executeUpdate(sql, [id]);

            if (affectedRows === 0) {
                throw new Error('Budget not found');
            }
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to delete budget:', error);
            }
            throw new Error(`Failed to delete budget: ${error}`);
        }
    }

    /**
     * Get budget usage for a specific budget and month
     * Requirements: 6.2, 6.6
     */
    public async getBudgetUsage(budgetId: number, month: number, year: number): Promise<BudgetUsage> {
        try {
            // Get budget information
            const budget = await this.getBudgetById(budgetId);
            if (!budget) {
                throw new Error('Budget not found');
            }

            // Calculate spent amount for the specified month
            const spentAmount = await this.getSpentAmountForMonth(budget.categoryId, month, year);

            // Calculate derived values
            const remainingAmount = Math.max(0, budget.monthlyLimit - spentAmount);
            const percentageUsed = budget.monthlyLimit > 0 ? (spentAmount / budget.monthlyLimit) * 100 : 0;
            const isOverBudget = spentAmount > budget.monthlyLimit;

            return {
                budgetId: budget.id,
                categoryName: budget.categoryName,
                monthlyLimit: budget.monthlyLimit,
                spentAmount,
                remainingAmount,
                percentageUsed: Math.round(percentageUsed * 100) / 100, // Round to 2 decimal places
                isOverBudget
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get budget usage:', error);
            }
            throw new Error(`Failed to get budget usage: ${error}`);
        }
    }

    /**
     * Get budget usage for all budgets in a specific month
     * Requirements: 6.2, 6.6
     */
    public async getAllBudgetUsage(month: number, year: number): Promise<BudgetUsage[]> {
        try {
            const budgets = await this.getBudgets();
            const usagePromises = budgets.map(budget =>
                this.getBudgetUsage(budget.id, month, year)
            );

            return Promise.all(usagePromises);
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get all budget usage:', error);
            }
            throw new Error(`Failed to get budget usage: ${error}`);
        }
    }

    /**
     * Get budget usage for current month
     * Requirements: 6.2, 6.6
     */
    public async getCurrentMonthBudgetUsage(): Promise<BudgetUsage[]> {
        const now = new Date();
        const currentMonth = now.getMonth() + 1; // JavaScript months are 0-indexed
        const currentYear = now.getFullYear();

        return this.getAllBudgetUsage(currentMonth, currentYear);
    }

    /**
     * Check if a category already has a budget
     * Requirements: 6.1
     */
    public async hasBudgetForCategory(categoryId: number): Promise<boolean> {
        try {
            const sql = 'SELECT COUNT(*) as count FROM budgets WHERE category_id = ?';
            const rows = await databaseService.executeQuery(sql, [categoryId]);

            const count = rows[0]?.count as number || 0;
            return count > 0;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to check budget for category:', error);
            }
            throw new Error(`Failed to check budget for category: ${error}`);
        }
    }

    /**
     * Get spent amount for a specific category and month
     * Requirements: 6.6
     */
    private async getSpentAmountForMonth(categoryId: number, month: number, year: number): Promise<number> {
        try {
            // Create date range for the specified month
            const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
            const lastDay = new Date(year, month, 0).getDate(); // Get last day of month
            const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;

            const sql = `
                SELECT COALESCE(SUM(amount), 0) as total
                FROM transactions
                WHERE category_id = ? 
                AND type = 'expense'
                AND date >= ? 
                AND date <= ?
            `;

            const rows = await databaseService.executeQuery(sql, [categoryId, startDate, endDate]);

            return rows[0]?.total as number || 0;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get spent amount for month:', error);
            }
            throw new Error(`Failed to get spent amount: ${error}`);
        }
    }

    /**
     * Validate budget creation request
     */
    private validateBudgetRequest(request: CreateBudgetRequest): void {
        if (!Number.isInteger(request.categoryId) || request.categoryId <= 0) {
            throw new Error('Category ID must be a positive integer');
        }

        this.validateMonthlyLimit(request.monthlyLimit);
    }

    /**
     * Validate monthly limit value
     */
    private validateMonthlyLimit(monthlyLimit: number): void {
        if (typeof monthlyLimit !== 'number' || monthlyLimit <= 0) {
            throw new Error('Monthly limit must be a positive number');
        }

        if (!Number.isFinite(monthlyLimit)) {
            throw new Error('Monthly limit must be a finite number');
        }

        // Reasonable upper limit to prevent overflow issues
        if (monthlyLimit > 999999999.99) {
            throw new Error('Monthly limit cannot exceed 999,999,999.99');
        }
    }

    /**
     * Validate that category exists and is an expense category
     */
    private async validateCategoryForBudget(categoryId: number): Promise<void> {
        const sql = 'SELECT type FROM categories WHERE id = ?';
        const rows = await databaseService.executeQuery(sql, [categoryId]);

        if (rows.length === 0) {
            throw new Error('Category does not exist');
        }

        const categoryType = rows[0].type as string;
        if (categoryType !== 'expense') {
            throw new Error('Budgets can only be created for expense categories');
        }
    }

    /**
     * Validate that no budget already exists for this category
     */
    private async validateNoDuplicateBudget(categoryId: number): Promise<void> {
        const hasBudget = await this.hasBudgetForCategory(categoryId);
        if (hasBudget) {
            throw new Error('A budget already exists for this category');
        }
    }
}

// Export singleton instance
export const budgetService = BudgetService.getInstance();