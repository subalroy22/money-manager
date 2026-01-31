/**
 * Unit tests for ReportService
 * 
 * These tests validate the core functionality of report generation
 * including monthly/yearly reports, category breakdowns, and CSV export.
 */

import { ReportService } from '../ReportService';
import { databaseService } from '../../database/DatabaseService';
import { TransactionFilters } from '../../../models';

// Mock the database service
jest.mock('../../database/DatabaseService');

describe('ReportService', () => {
    let reportService: ReportService;
    let mockDatabaseService: jest.Mocked<typeof databaseService>;

    beforeEach(() => {
        reportService = ReportService.getInstance();
        mockDatabaseService = databaseService as jest.Mocked<typeof databaseService>;
        jest.clearAllMocks();
    });

    describe('generateMonthlyReport', () => {
        it('should generate monthly report with correct calculations', async () => {
            // Arrange
            const month = 1;
            const year = 2024;

            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([
                    { type: 'income', total: 5000 },
                    { type: 'expense', total: 3000 }
                ]) // getFinancialTotals
                .mockResolvedValueOnce([{ count: 25 }]) // getTransactionCount
                .mockResolvedValueOnce([
                    {
                        categoryId: 1,
                        categoryName: 'Food & Dining',
                        amount: 1500,
                        transactionCount: 10
                    },
                    {
                        categoryId: 2,
                        categoryName: 'Transportation',
                        amount: 1000,
                        transactionCount: 8
                    }
                ]); // getCategoryBreakdown

            // Act
            const result = await reportService.generateMonthlyReport(month, year);

            // Assert
            expect(result).toEqual({
                month: 1,
                year: 2024,
                totalIncome: 5000,
                totalExpenses: 3000,
                netBalance: 2000,
                transactionCount: 25,
                categoryBreakdown: [
                    {
                        categoryId: 1,
                        categoryName: 'Food & Dining',
                        amount: 1500,
                        percentage: 60,
                        transactionCount: 10
                    },
                    {
                        categoryId: 2,
                        categoryName: 'Transportation',
                        amount: 1000,
                        percentage: 40,
                        transactionCount: 8
                    }
                ]
            });
        });

        it('should validate month parameter', async () => {
            // Act & Assert
            await expect(reportService.generateMonthlyReport(0, 2024)).rejects.toThrow(
                'Month must be an integer between 1 and 12'
            );

            await expect(reportService.generateMonthlyReport(13, 2024)).rejects.toThrow(
                'Month must be an integer between 1 and 12'
            );
        });

        it('should validate year parameter', async () => {
            // Act & Assert
            await expect(reportService.generateMonthlyReport(1, 1800)).rejects.toThrow(
                'Year must be an integer between 1900 and 2100'
            );

            await expect(reportService.generateMonthlyReport(1, 2200)).rejects.toThrow(
                'Year must be an integer between 1900 and 2100'
            );
        });

        it('should handle database errors gracefully', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockRejectedValue(new Error('Database error'));

            // Act & Assert
            await expect(reportService.generateMonthlyReport(1, 2024)).rejects.toThrow(
                'Failed to generate monthly report'
            );
        });
    });

    describe('generateYearlyReport', () => {
        it('should generate yearly report with monthly data', async () => {
            // Arrange
            const year = 2024;

            // Mock financial totals for the year
            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([
                    { type: 'income', total: 60000 },
                    { type: 'expense', total: 45000 }
                ]); // getFinancialTotals for year

            // Mock monthly data (12 months)
            for (let month = 1; month <= 12; month++) {
                mockDatabaseService.executeQuery
                    .mockResolvedValueOnce([
                        { type: 'income', total: 5000 },
                        { type: 'expense', total: 3750 }
                    ]); // getFinancialTotals for each month
            }

            // Mock top categories
            mockDatabaseService.executeQuery
                .mockResolvedValueOnce([
                    {
                        categoryId: 1,
                        categoryName: 'Food & Dining',
                        amount: 18000,
                        transactionCount: 120
                    },
                    {
                        categoryId: 2,
                        categoryName: 'Transportation',
                        amount: 12000,
                        transactionCount: 96
                    }
                ]); // getTopCategories

            // Act
            const result = await reportService.generateYearlyReport(year);

            // Assert
            expect(result.year).toBe(2024);
            expect(result.totalIncome).toBe(60000);
            expect(result.totalExpenses).toBe(45000);
            expect(result.netBalance).toBe(15000);
            expect(result.monthlyData).toHaveLength(12);
            expect(result.topCategories).toHaveLength(2);

            // Check monthly data structure
            result.monthlyData.forEach((monthData, index) => {
                expect(monthData.month).toBe(index + 1);
                expect(monthData.income).toBe(5000);
                expect(monthData.expenses).toBe(3750);
                expect(monthData.balance).toBe(1250);
            });
        });

        it('should validate year parameter', async () => {
            // Act & Assert
            await expect(reportService.generateYearlyReport(1800)).rejects.toThrow(
                'Year must be an integer between 1900 and 2100'
            );
        });
    });

    describe('getCategoryBreakdown', () => {
        it('should calculate category breakdown with percentages', async () => {
            // Arrange
            const startDate = '2024-01-01';
            const endDate = '2024-01-31';

            mockDatabaseService.executeQuery.mockResolvedValue([
                {
                    categoryId: 1,
                    categoryName: 'Food & Dining',
                    amount: 1500,
                    transactionCount: 10
                },
                {
                    categoryId: 2,
                    categoryName: 'Transportation',
                    amount: 500,
                    transactionCount: 5
                }
            ]);

            // Act
            const result = await reportService.getCategoryBreakdown(startDate, endDate);

            // Assert
            expect(result).toEqual([
                {
                    categoryId: 1,
                    categoryName: 'Food & Dining',
                    amount: 1500,
                    percentage: 75,
                    transactionCount: 10
                },
                {
                    categoryId: 2,
                    categoryName: 'Transportation',
                    amount: 500,
                    percentage: 25,
                    transactionCount: 5
                }
            ]);
        });

        it('should handle empty results', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockResolvedValue([]);

            // Act
            const result = await reportService.getCategoryBreakdown('2024-01-01', '2024-01-31');

            // Assert
            expect(result).toEqual([]);
        });

        it('should validate date range', async () => {
            // Act & Assert
            await expect(reportService.getCategoryBreakdown('2024-01-31', '2024-01-01')).rejects.toThrow(
                'Start date cannot be after end date'
            );

            await expect(reportService.getCategoryBreakdown('invalid-date', '2024-01-31')).rejects.toThrow(
                'Start date must be in YYYY-MM-DD format'
            );
        });
    });

    describe('exportTransactionsToCSV', () => {
        it('should export transactions to CSV format', async () => {
            // Arrange
            const mockTransactions = [
                {
                    id: 1,
                    type: 'expense',
                    amount: 50.25,
                    categoryName: 'Food & Dining',
                    date: '2024-01-15',
                    note: 'Lunch at restaurant',
                    createdAt: '2024-01-15T12:00:00Z'
                },
                {
                    id: 2,
                    type: 'income',
                    amount: 3000,
                    categoryName: 'Salary',
                    date: '2024-01-01',
                    note: null,
                    createdAt: '2024-01-01T09:00:00Z'
                }
            ];

            mockDatabaseService.executeQuery.mockResolvedValue(mockTransactions);

            // Act
            const result = await reportService.exportTransactionsToCSV();

            // Assert
            const expectedCsv = 'ID,Type,Amount,Category,Date,Note,Created At\n' +
                '1,expense,50.25,Food & Dining,2024-01-15,Lunch at restaurant,2024-01-15T12:00:00Z\n' +
                '2,income,3000,Salary,2024-01-01,,2024-01-01T09:00:00Z';

            expect(result).toBe(expectedCsv);
        });

        it('should handle CSV field escaping', async () => {
            // Arrange
            const mockTransactions = [
                {
                    id: 1,
                    type: 'expense',
                    amount: 25.50,
                    categoryName: 'Food, Dining & Entertainment',
                    date: '2024-01-15',
                    note: 'Note with "quotes" and, commas',
                    createdAt: '2024-01-15T12:00:00Z'
                }
            ];

            mockDatabaseService.executeQuery.mockResolvedValue(mockTransactions);

            // Act
            const result = await reportService.exportTransactionsToCSV();

            // Assert
            expect(result).toContain('"Food, Dining & Entertainment"');
            expect(result).toContain('"Note with ""quotes"" and, commas"');
        });

        it('should apply filters when provided', async () => {
            // Arrange
            const filters: TransactionFilters = {
                type: 'expense',
                categoryIds: [1, 2],
                startDate: '2024-01-01',
                endDate: '2024-01-31'
            };

            mockDatabaseService.executeQuery.mockResolvedValue([]);

            // Act
            await reportService.exportTransactionsToCSV(filters);

            // Assert
            expect(mockDatabaseService.executeQuery).toHaveBeenCalledWith(
                expect.stringContaining('WHERE t.type = ? AND t.category_id IN (?,?) AND t.date >= ? AND t.date <= ?'),
                ['expense', 1, 2, '2024-01-01', '2024-01-31']
            );
        });

        it('should handle database errors gracefully', async () => {
            // Arrange
            mockDatabaseService.executeQuery.mockRejectedValue(new Error('Database error'));

            // Act & Assert
            await expect(reportService.exportTransactionsToCSV()).rejects.toThrow(
                'Failed to export transactions to CSV'
            );
        });
    });

    describe('singleton pattern', () => {
        it('should return the same instance', () => {
            // Act
            const instance1 = ReportService.getInstance();
            const instance2 = ReportService.getInstance();

            // Assert
            expect(instance1).toBe(instance2);
        });
    });
});