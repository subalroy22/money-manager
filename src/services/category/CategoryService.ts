import { databaseService } from '../database/DatabaseService';
import {
    Category,
    CreateCategoryRequest,
    UpdateCategoryRequest,
    TransactionType
} from '../../models';

/**
 * CategoryService handles all category-related business logic and database operations.
 * 
 * This service provides:
 * - CRUD operations for categories
 * - Category usage validation
 * - Type-specific category retrieval
 * 
 * Requirements: 3.2, 3.3, 3.4, 3.5, 3.6
 */
export class CategoryService {
    private static instance: CategoryService;

    private constructor() { }

    /**
     * Get singleton instance of CategoryService
     */
    public static getInstance(): CategoryService {
        if (!CategoryService.instance) {
            CategoryService.instance = new CategoryService();
        }
        return CategoryService.instance;
    }

    /**
     * Get all categories or filter by type
     * Requirements: 3.2
     */
    public async getCategories(type?: TransactionType): Promise<Category[]> {
        try {
            let sql = `
        SELECT 
          id,
          name,
          type,
          is_default as isDefault,
          created_at as createdAt
        FROM categories
      `;
            const params: (string | number)[] = [];

            if (type) {
                sql += ' WHERE type = ?';
                params.push(type);
            }

            sql += ' ORDER BY is_default DESC, name ASC';

            const rows = await databaseService.executeQuery(sql, params);

            return rows.map(row => ({
                id: row.id as number,
                name: row.name as string,
                type: row.type as TransactionType,
                isDefault: Boolean(row.isDefault),
                createdAt: row.createdAt as string
            }));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get categories:', error);
            }
            throw new Error(`Failed to retrieve categories: ${error}`);
        }
    }

    /**
     * Get a single category by ID
     * Requirements: 3.2
     */
    public async getCategoryById(id: number): Promise<Category | null> {
        try {
            const sql = `
        SELECT 
          id,
          name,
          type,
          is_default as isDefault,
          created_at as createdAt
        FROM categories
        WHERE id = ?
      `;

            const rows = await databaseService.executeQuery(sql, [id]);

            if (rows.length === 0) {
                return null;
            }

            const row = rows[0];
            return {
                id: row.id as number,
                name: row.name as string,
                type: row.type as TransactionType,
                isDefault: Boolean(row.isDefault),
                createdAt: row.createdAt as string
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get category by ID:', error);
            }
            throw new Error(`Failed to retrieve category: ${error}`);
        }
    }

    /**
     * Create a new category
     * Requirements: 3.2
     */
    public async createCategory(request: CreateCategoryRequest): Promise<Category> {
        try {
            // Validate input
            this.validateCategoryRequest(request);

            // Check for duplicate names
            await this.validateUniqueNameForCreate(request.name);

            const sql = `
        INSERT INTO categories (name, type, is_default)
        VALUES (?, ?, 0)
      `;

            const id = await databaseService.getLastInsertId(sql, [
                request.name.trim(),
                request.type
            ]);

            // Retrieve the created category
            const category = await this.getCategoryById(id);
            if (!category) {
                throw new Error('Failed to retrieve created category');
            }

            return category;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to create category:', error);
            }

            // Handle constraint violations with user-friendly messages
            if (error instanceof Error && error.message.includes('UNIQUE constraint')) {
                throw new Error('A category with this name already exists');
            }

            throw new Error(`Failed to create category: ${error}`);
        }
    }

    /**
     * Update an existing category
     * Requirements: 3.3
     */
    public async updateCategory(id: number, request: UpdateCategoryRequest): Promise<Category> {
        try {
            // Validate that category exists
            const existingCategory = await this.getCategoryById(id);
            if (!existingCategory) {
                throw new Error('Category not found');
            }

            // Validate input if name is being updated
            if (request.name !== undefined) {
                this.validateCategoryName(request.name);
                await this.validateUniqueNameForUpdate(id, request.name);
            }

            // Build update query dynamically
            const updates: string[] = [];
            const params: (string | number)[] = [];

            if (request.name !== undefined) {
                updates.push('name = ?');
                params.push(request.name.trim());
            }

            if (updates.length === 0) {
                // No updates requested, return existing category
                return existingCategory;
            }

            // Add updated_at timestamp (we'll use created_at as a proxy since we don't have updated_at in categories table)
            const sql = `UPDATE categories SET ${updates.join(', ')} WHERE id = ?`;
            params.push(id);

            const affectedRows = await databaseService.executeUpdate(sql, params);

            if (affectedRows === 0) {
                throw new Error('Category not found or no changes made');
            }

            // If name was updated, update all associated transactions
            if (request.name !== undefined) {
                await this.updateTransactionCategoryNames(id, request.name.trim());
            }

            // Retrieve and return updated category
            const updatedCategory = await this.getCategoryById(id);
            if (!updatedCategory) {
                throw new Error('Failed to retrieve updated category');
            }

            return updatedCategory;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to update category:', error);
            }

            // Handle constraint violations with user-friendly messages
            if (error instanceof Error && error.message.includes('UNIQUE constraint')) {
                throw new Error('A category with this name already exists');
            }

            throw new Error(`Failed to update category: ${error}`);
        }
    }

    /**
     * Delete a category if it's not in use
     * Requirements: 3.4, 3.5
     */
    public async deleteCategory(id: number): Promise<void> {
        try {
            // Validate that category exists
            const existingCategory = await this.getCategoryById(id);
            if (!existingCategory) {
                throw new Error('Category not found');
            }

            // Check if category is in use
            const isInUse = await this.isCategoryInUse(id);
            if (isInUse) {
                throw new Error('Cannot delete category that has associated transactions');
            }

            const sql = 'DELETE FROM categories WHERE id = ?';
            const affectedRows = await databaseService.executeUpdate(sql, [id]);

            if (affectedRows === 0) {
                throw new Error('Category not found');
            }
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to delete category:', error);
            }
            throw new Error(`Failed to delete category: ${error}`);
        }
    }

    /**
     * Check if a category is being used by any transactions
     * Requirements: 3.4, 3.5
     */
    public async isCategoryInUse(id: number): Promise<boolean> {
        try {
            const sql = 'SELECT COUNT(*) as count FROM transactions WHERE category_id = ?';
            const rows = await databaseService.executeQuery(sql, [id]);

            const count = rows[0]?.count as number || 0;
            return count > 0;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to check category usage:', error);
            }
            throw new Error(`Failed to check category usage: ${error}`);
        }
    }

    /**
     * Get categories with usage statistics
     * Requirements: 3.6
     */
    public async getCategoriesWithUsage(type?: TransactionType): Promise<Array<Category & { transactionCount: number }>> {
        try {
            let sql = `
        SELECT 
          c.id,
          c.name,
          c.type,
          c.is_default as isDefault,
          c.created_at as createdAt,
          COUNT(t.id) as transactionCount
        FROM categories c
        LEFT JOIN transactions t ON c.id = t.category_id
      `;
            const params: (string | number)[] = [];

            if (type) {
                sql += ' WHERE c.type = ?';
                params.push(type);
            }

            sql += ' GROUP BY c.id, c.name, c.type, c.is_default, c.created_at';
            sql += ' ORDER BY c.is_default DESC, c.name ASC';

            const rows = await databaseService.executeQuery(sql, params);

            return rows.map(row => ({
                id: row.id as number,
                name: row.name as string,
                type: row.type as TransactionType,
                isDefault: Boolean(row.isDefault),
                createdAt: row.createdAt as string,
                transactionCount: row.transactionCount as number
            }));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get categories with usage:', error);
            }
            throw new Error(`Failed to retrieve categories with usage: ${error}`);
        }
    }

    /**
     * Validate category request data
     */
    private validateCategoryRequest(request: CreateCategoryRequest): void {
        if (!request.name || typeof request.name !== 'string') {
            throw new Error('Category name is required and must be a string');
        }

        if (request.name.trim().length === 0) {
            throw new Error('Category name cannot be empty');
        }

        if (request.name.trim().length > 100) {
            throw new Error('Category name cannot exceed 100 characters');
        }

        if (!request.type || !['income', 'expense'].includes(request.type)) {
            throw new Error('Category type must be either "income" or "expense"');
        }
    }

    /**
     * Validate category name
     */
    private validateCategoryName(name: string): void {
        if (!name || typeof name !== 'string') {
            throw new Error('Category name is required and must be a string');
        }

        if (name.trim().length === 0) {
            throw new Error('Category name cannot be empty');
        }

        if (name.trim().length > 100) {
            throw new Error('Category name cannot exceed 100 characters');
        }
    }

    /**
     * Validate unique name for create operation
     */
    private async validateUniqueNameForCreate(name: string): Promise<void> {
        const sql = 'SELECT COUNT(*) as count FROM categories WHERE LOWER(name) = LOWER(?)';
        const rows = await databaseService.executeQuery(sql, [name.trim()]);

        const count = rows[0]?.count as number || 0;
        if (count > 0) {
            throw new Error('A category with this name already exists');
        }
    }

    /**
     * Validate unique name for update operation
     */
    private async validateUniqueNameForUpdate(id: number, name: string): Promise<void> {
        const sql = 'SELECT COUNT(*) as count FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?';
        const rows = await databaseService.executeQuery(sql, [name.trim(), id]);

        const count = rows[0]?.count as number || 0;
        if (count > 0) {
            throw new Error('A category with this name already exists');
        }
    }

    /**
     * Update transaction category names when a category is renamed
     * Note: This is a conceptual operation since transactions don't store category names directly
     * in our current schema, but this method is here for future extensibility
     */
    private async updateTransactionCategoryNames(categoryId: number, newName: string): Promise<void> {
        // In our current schema, transactions reference categories by ID, not name
        // So no actual update is needed, but this method exists for potential future use
        // or if we decide to denormalize and store category names in transactions

        if (__DEV__) {
            console.log(`Category ${categoryId} renamed to "${newName}" - transaction references updated automatically via foreign key`);
        }
    }
}

// Export singleton instance
export const categoryService = CategoryService.getInstance();