/**
 * Property-based tests for BudgetService
 * 
 * These tests validate universal properties that should hold true
 * for all valid inputs to the BudgetService.
 * 
 * Feature: money-manager
 */

import * as fc from 'fast-check';
import { BudgetService } from '../BudgetService';
import { databaseService } from '../../database/DatabaseService';
import { CreateBudgetRequest, UpdateBudgetRequest } from '../../../models';

// Mock the database service
jest.mock('../../database/DatabaseService');

describe('BudgetService Property Tests', () => {
    let budgetService: BudgetService;
    let mockDatabaseService: jest.Mocked<typeof databaseService>;

    beforeEach(() => {
        budgetService = BudgetService.getInstance();
        mockDatabaseService = databaseService as jest.Mocked<typeof databaseService>;
        jest.clearAllMocks();
    });

    // Property 8: Budget Management
    // **Validates: Requirements 6.1, 6.2, 6.4, 6.6**
    describe('Property 8: Budget Management', () => {
        it('should require valid category and positive monthly limit for budget creation', async () => {
            // Feature: money-manager, Property 8: For any budget, creating it should require a valid category and positive monthly limit, and budget calculations should accurately reflect spent amount, remaining amount, and percentage used based on current month transactions only.

            await fc.assert(
                fc.asyncProperty(
                    fc.integer({ min: 1, max: 1000 }), // categoryId
                    fc.float({ min: 0.01, max: 999999.99 }), // monthlyLimit
                    async (categoryId, monthlyLimit) => {
                        // Arrange
                        const request: CreateBudgetRequest = {
                            categoryId,
                            monthlyLimit
                        };

                        const mockBudget = {
                            id: 1,
                            categoryId,
                            categoryName: 'Test Category',
                            monthlyLimit,
                            createdAt: '2024-01-01T00:00:00Z',
                            updatedAt: '2024-01-01T00:00:00Z'
                        };

                        mockDatabaseService.executeQuery
                            .mockResolvedValueOnce([{ type: 'expense' }]) // validateCategoryForBudget
                            .mockResolvedValueOnce([{ count: 0 }]) // validateNoDuplicateBudget
                            .mockResolvedValueOnce([mockBudget]); // getBudgetById

                        mockDatabaseService.getLastInsertId.mockResolvedValue(1);

                        // Act
                        const result = await budgetService.createBudget(request);

                        // Assert
                        expect(result.categoryId).toBe(categoryId);
                        expect(result.monthlyLimit).toBe(monthlyLimit);
                        expect(result.monthlyLimit).toBeGreaterThan(0);
                    }
                ),
                { numRuns: 50 }
            );
        });

        it('should calculate budget usage accurately', async () => {
            // Feature: money-manager, Property 8: Budget calculations should accurately reflect spent amount, remaining amount, and percentage used

            await fc.assert(
                fc.asyncProperty(
                    fc.float({ min: 100, max: 1000 }), // monthlyLimit
                    fc.float({ min: 0, max: 1200 }), // spentAmount
                    async (monthlyLimit, spentAmount) => {
                        // Arrange
                        const mockBudget = {
                            id: 1,
                            categoryId: 1,
                            categoryName: 'Test Category',
                            monthlyLimit,
                            createdAt: '2024-01-01T00:00:00Z',
                            updatedAt: '2024-01-01T00:00:00Z'
                        };

                        mockDatabaseService.executeQuery
                            .mockResolvedValueOnce([mockBudget]) // getBudgetById
                            .mockResolvedValueOnce([{ total: spentAmount }]); // getSpentAmountForMonth

                        // Act
                        const result = await budgetService.getBudgetUsage(1, 1, 2024);

                        // Assert - Budget calculations should be accurate
                        const expectedRemainingAmount = Math.max(0, monthlyLimit - spentAmount);
                        const expectedPercentageUsed = monthlyLimit > 0 ? (spentAmount / monthlyLimit) * 100 : 0;
                        const expectedIsOverBudget = spentAmount > monthlyLimit;

                        expect(result.monthlyLimit).toBe(monthlyLimit);
                        expect(result.spentAmount).toBe(spentAmount);
                        expect(result.remainingAmount).toBe(expectedRemainingAmount);
                        expect(result.percentageUsed).toBeCloseTo(expectedPercentageUsed, 2);
                        expect(result.isOverBudget).toBe(expectedIsOverBudget);

                        // Remaining amount should never be negative
                        expect(result.remainingAmount).toBeGreaterThanOrEqual(0);

                        // Percentage used should be non-negative
                        expect(result.percentageUsed).toBeGreaterThanOrEqual(0);
                    }
                ),
                { numRuns: 100 }
            );
        });
    });

    // Property 9: Budget Operations
    // **Validates: Requirements 6.5**
    describe('Property 9: Budget Operations', () => {
        it('should recalculate derived values when monthly limit is updated', async () => {
            // Feature: money-manager, Property 9: For any budget, updating the monthly limit should recalculate all derived values

            await fc.assert(
                fc.asyncProperty(
                    fc.float({ min: 100, max: 1000 }), // originalLimit
                    fc.float({ min: 100, max: 1000 }), // newLimit
                    fc.float({ min: 0, max: 500 }), // spentAmount
                    async (originalLimit, newLimit, spentAmount) => {
                        // Arrange
                        const existingBudget = {
                            id: 1,
                            categoryId: 1,
                            categoryName: 'Test Category',
                            monthlyLimit: originalLimit,
                            createdAt: '2024-01-01T00:00:00Z',
                            updatedAt: '2024-01-01T00:00:00Z'
                        };

                        const updatedBudget = { ...existingBudget, monthlyLimit: newLimit };

                        const updateRequest: UpdateBudgetRequest = {
                            monthlyLimit: newLimit
                        };

                        mockDatabaseService.executeQuery
                            .mockResolvedValueOnce([existingBudget]) // getBudgetById (existing)
                            .mockResolvedValueOnce([updatedBudget]) // getBudgetById (updated)
                            .mockResolvedValueOnce([updatedBudget]) // getBudgetById for usage calculation
                            .mockResolvedValueOnce([{ total: spentAmount }]); // getSpentAmountForMonth

                        mockDatabaseService.executeUpdate.mockResolvedValue(1);

                        // Act
                        const result = await budgetService.updateBudget(1, updateRequest);
                        const usage = await budgetService.getBudgetUsage(1, 1, 2024);

                        // Assert - Updated budget should have new limit
                        expect(result.monthlyLimit).toBe(newLimit);

                        // Assert - Derived values should be recalculated with new limit
                        const expectedRemainingAmount = Math.max(0, newLimit - spentAmount);
                        const expectedPercentageUsed = newLimit > 0 ? (spentAmount / newLimit) * 100 : 0;
                        const expectedIsOverBudget = spentAmount > newLimit;

                        expect(usage.monthlyLimit).toBe(newLimit);
                        expect(usage.remainingAmount).toBe(expectedRemainingAmount);
                        expect(usage.percentageUsed).toBeCloseTo(expectedPercentageUsed, 2);
                        expect(usage.isOverBudget).toBe(expectedIsOverBudget);
                    }
                ),
                { numRuns: 50 }
            );
        });
    });

    // Input Validation Properties
    describe('Input Validation Properties', () => {
        it('should reject invalid category IDs', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.oneof(
                        fc.integer({ max: 0 }), // Non-positive integers
                        fc.float(), // Non-integers
                        fc.constant(null),
                        fc.constant(undefined)
                    ),
                    fc.float({ min: 0.01, max: 1000 }),
                    async (invalidCategoryId, monthlyLimit) => {
                        // Arrange
                        const request = {
                            categoryId: invalidCategoryId as any,
                            monthlyLimit
                        };

                        // Act & Assert
                        await expect(budgetService.createBudget(request)).rejects.toThrow();
                    }
                ),
                { numRuns: 30 }
            );
        });

        it('should reject invalid monthly limits', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.integer({ min: 1, max: 100 }),
                    fc.oneof(
                        fc.float({ max: 0 }), // Non-positive numbers
                        fc.constant(Infinity),
                        fc.constant(-Infinity),
                        fc.constant(NaN),
                        fc.constant(null),
                        fc.constant(undefined)
                    ),
                    async (categoryId, invalidLimit) => {
                        // Arrange
                        const request = {
                            categoryId,
                            monthlyLimit: invalidLimit as any
                        };

                        // Act & Assert
                        await expect(budgetService.createBudget(request)).rejects.toThrow();
                    }
                ),
                { numRuns: 30 }
            );
        });
    });

    // Data Consistency Properties
    describe('Data Consistency Properties', () => {
        it('should maintain budget ID consistency across operations', async () => {
            await fc.assert(
                fc.asyncProperty(
                    fc.integer({ min: 1, max: 1000 }),
                    fc.float({ min: 0.01, max: 1000 }),
                    async (budgetId, monthlyLimit) => {
                        // Arrange
                        const mockBudget = {
                            id: budgetId,
                            categoryId: 1,
                            categoryName: 'Test Category',
                            monthlyLimit,
                            createdAt: '2024-01-01T00:00:00Z',
                            updatedAt: '2024-01-01T00:00:00Z'
                        };

                        mockDatabaseService.executeQuery
                            .mockResolvedValue([mockBudget]);

                        // Act
                        const retrievedBudget = await budgetService.getBudgetById(budgetId);

                        // Assert - Budget ID should remain consistent
                        expect(retrievedBudget?.id).toBe(budgetId);
                    }
                ),
                { numRuns: 50 }
            );
        });
    });
});