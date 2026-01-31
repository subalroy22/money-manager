/**
 * Unit tests for BudgetService
 * 
 * These tests validate the core functionality of budget management
 * including CRUD operations, validation, and usage calculations.
 */

import { BudgetService } from '../BudgetService';
import { databaseService } from '../../database/DatabaseService';
import { CreateBudgetRequest, UpdateBudgetRequest } from '../../../models';

// Mock the database service
jest.mock('../../database/DatabaseService');

describe('BudgetService', () => {
    let budgetService: BudgetService;
    let mockDatabaseService: jest.Mocked<typeof databaseService>;

    beforeEach(() => {
        budgetService = BudgetService.getInstance();
        mockDatabaseService = databaseService as jest.Mocked<typeof databaseService>;
        jest.clearAllMocks();
    });

    describe('getBudgets', () => {
        it('should return all budgets with category information', async () => {
            // Arrange
            const mockBudgets = [
                {
                    id: 1,
                    categoryId: 1,
                    categoryName: 'Food & Dining',
                    monthlyLimit: 500,
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                }
            ];

            mockDatabaseService.executeQuery.mockResolvedValue(mockBudgets);

            // Act
            const result = await budgetService.getBudgets();

            // Assert
            expect(result).toEqual(mockBudgets);
            expect(mockDatabaseService.executeQuery).toHaveBeenCalledWith(
                expect.stringContaining('SELECT')
            );
        });

        it('should handle database errors gracefully', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockRejectedValue(new Error('Database error'));

            // Act & Assert
            await expect(budgetService.getBudgets()).rejects.toThrow('Failed to retrieve budgets');
        });
    });

    describe('createBudget', () => {
        const validRequest: CreateBudgetRequest = {
            categoryId: 1,
            monthlyLimit: 500
        };

        it('should create a budget successfully', async () => {
            // Arrange
            const mockBudget = {
                id: 1,
                categoryId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([{ type: 'expense' }]) // validateCategoryForBudget
                .mockResolvedValueOnce([{ count: 0 }]) // validateNoDuplicateBudget
                .mockResolvedValueOnce([mockBudget]); // getBudgetById

            mockDatabaseService.getLastInsertId.mockResolvedValue(1);

            // Act
            const result = await budgetService.createBudget(validRequest);

            // Assert
            expect(result).toEqual(mockBudget);
            expect(mockDatabaseService.getLastInsertId).toHaveBeenCalledWith(
                expect.stringContaining('INSERT INTO budgets'),
                [1, 500]
            );
        });

        it('should validate required fields', async () => {
            // Arrange
            const invalidRequest = {
                categoryId: 0,
                monthlyLimit: -100
            };

            // Act & Assert
            await expect(budgetService.createBudget(invalidRequest)).rejects.toThrow(
                'Category ID must be a positive integer'
            );
        });

        it('should validate monthly limit is positive', async () => {
            // Arrange
            const invalidRequest = {
                categoryId: 1,
                monthlyLimit: -100
            };

            // Act & Assert
            await expect(budgetService.createBudget(invalidRequest)).rejects.toThrow(
                'Monthly limit must be a positive number'
            );
        });

        it('should prevent duplicate budgets for same category', async () => {
            // Arrange
            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([{ type: 'expense' }]) // validateCategoryForBudget
                .mockResolvedValueOnce([{ count: 1 }]); // validateNoDuplicateBudget

            // Act & Assert
            await expect(budgetService.createBudget(validRequest)).rejects.toThrow(
                'A budget already exists for this category'
            );
        });

        it('should only allow budgets for expense categories', async () => {
            // Arrange
            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([{ type: 'income' }]); // validateCategoryForBudget

            // Act & Assert
            await expect(budgetService.createBudget(validRequest)).rejects.toThrow(
                'Budgets can only be created for expense categories'
            );
        });
    });

    describe('updateBudget', () => {
        const updateRequest: UpdateBudgetRequest = {
            monthlyLimit: 600
        };

        it('should update budget successfully', async () => {
            // Arrange
            const existingBudget = {
                id: 1,
                categoryId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            const updatedBudget = { ...existingBudget, monthlyLimit: 600 };

            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([existingBudget]) // getBudgetById (existing)
                .mockResolvedValueOnce([updatedBudget]); // getBudgetById (updated)

            mockDatabaseService.executeUpdate.mockResolvedValue(1);

            // Act
            const result = await budgetService.updateBudget(1, updateRequest);

            // Assert
            expect(result).toEqual(updatedBudget);
            expect(mockDatabaseService.executeUpdate).toHaveBeenCalledWith(
                expect.stringContaining('UPDATE budgets'),
                [600, 1]
            );
        });

        it('should throw error if budget not found', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockResolvedValue([]);

            // Act & Assert
            await expect(budgetService.updateBudget(999, updateRequest)).rejects.toThrow(
                'Budget not found'
            );
        });

        it('should validate monthly limit when updating', async () => {
            // Arrange
            const existingBudget = {
                id: 1,
                categoryId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            mockDatabaseService.executeQuery.mockResolvedValue([existingBudget]);

            const invalidRequest = { monthlyLimit: -100 };

            // Act & Assert
            await expect(budgetService.updateBudget(1, invalidRequest)).rejects.toThrow(
                'Monthly limit must be a positive number'
            );
        });
    });

    describe('deleteBudget', () => {
        it('should delete budget successfully', async () => {
            // Arrange
            const existingBudget = {
                id: 1,
                categoryId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            mockDatabaseService.executeQuery.mockResolvedValue([existingBudget]);
            mockDatabaseService.executeUpdate.mockResolvedValue(1);

            // Act
            await budgetService.deleteBudget(1);

            // Assert
            expect(mockDatabaseService.executeUpdate).toHaveBeenCalledWith(
                'DELETE FROM budgets WHERE id = ?',
                [1]
            );
        });

        it('should throw error if budget not found', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockResolvedValue([]);

            // Act & Assert
            await expect(budgetService.deleteBudget(999)).rejects.toThrow('Budget not found');
        });
    });

    describe('getBudgetUsage', () => {
        it('should calculate budget usage correctly', async () => {
            // Arrange
            const mockBudget = {
                id: 1,
                categoryId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([mockBudget]) // getBudgetById
                .mockResolvedValueOnce([{ total: 300 }]); // getSpentAmountForMonth

            // Act
            const result = await budgetService.getBudgetUsage(1, 1, 2024);

            // Assert
            expect(result).toEqual({
                budgetId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                spentAmount: 300,
                remainingAmount: 200,
                percentageUsed: 60,
                isOverBudget: false
            });
        });

        it('should handle over-budget scenarios', async () => {
            // Arrange
            const mockBudget = {
                id: 1,
                categoryId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                createdAt: '2024-01-01T00:00:00Z',
                updatedAt: '2024-01-01T00:00:00Z'
            };

            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([mockBudget]) // getBudgetById
                .mockResolvedValueOnce([{ total: 600 }]); // getSpentAmountForMonth

            // Act
            const result = await budgetService.getBudgetUsage(1, 1, 2024);

            // Assert
            expect(result).toEqual({
                budgetId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                spentAmount: 600,
                remainingAmount: 0,
                percentageUsed: 120,
                isOverBudget: true
            });
        });

        it('should throw error if budget not found', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockResolvedValue([]);

            // Act & Assert
            await expect(budgetService.getBudgetUsage(999, 1, 2024)).rejects.toThrow(
                'Budget not found'
            );
        });
    });

    describe('hasBudgetForCategory', () => {
        it('should return true if category has budget', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockResolvedValue([{ count: 1 }]);

            // Act
            const result = await budgetService.hasBudgetForCategory(1);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false if category has no budget', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockResolvedValue([{ count: 0 }]);

            // Act
            const result = await budgetService.hasBudgetForCategory(1);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getCurrentMonthBudgetUsage', () => {
        it('should get budget usage for current month', async () => {
            // Arrange
            const mockBudgets = [
                {
                    id: 1,
                    categoryId: 1,
                    categoryName: 'Food & Dining',
                    monthlyLimit: 500,
                    createdAt: '2024-01-01T00:00:00Z',
                    updatedAt: '2024-01-01T00:00:00Z'
                }
            ];

            const mockUsage = {
                budgetId: 1,
                categoryName: 'Food & Dining',
                monthlyLimit: 500,
                spentAmount: 300,
                remainingAmount: 200,
                percentageUsed: 60,
                isOverBudget: false
            };

            mockDatabaseService.executeQuery
                .mockResolvedValueOnce(mockBudgets) // getBudgets
                .mockResolvedValueOnce([mockBudgets[0]]) // getBudgetById
                .mockResolvedValueOnce([{ total: 300 }]); // getSpentAmountForMonth

            // Act
            const result = await budgetService.getCurrentMonthBudgetUsage();

            // Assert
            expect(result).toEqual([mockUsage]);
        });
    });
});