import { databaseService } from '../database/DatabaseService';
import {
    MonthlyReport,
    YearlyReport,
    CategoryBreakdown,
    MonthlyData,
    TransactionFilters
} from '../../models';

/**
 * ReportService handles all report generation and data export functionality.
 * 
 * This service provides:
 * - Monthly and yearly financial report generation
 * - Category breakdown calculations
 * - CSV export functionality
 * - Financial analytics and summaries
 * 
 * Requirements: 7.1, 7.2, 7.3, 7.4
 */
export class ReportService {
    private static instance: ReportService;

    private constructor() { }

    /**
     * Get singleton instance of ReportService
     */
    public static getInstance(): ReportService {
        if (!ReportService.instance) {
            ReportService.instance = new ReportService();
        }
        return ReportService.instance;
    }

    /**
     * Generate monthly financial report
     * Requirements: 7.1
     */
    public async generateMonthlyReport(month: number, year: number): Promise<MonthlyReport> {
        try {
            // Validate input parameters
            this.validateMonthYear(month, year);

            // Create date range for the specified month
            const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
            const lastDay = new Date(year, month, 0).getDate();
            const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;

            // Get financial totals for the month
            const totals = await this.getFinancialTotals(startDate, endDate);

            // Get transaction count for the month
            const transactionCount = await this.getTransactionCount(startDate, endDate);

            // Get category breakdown for the month
            const categoryBreakdown = await this.getCategoryBreakdown(startDate, endDate);

            return {
                month,
                year,
                totalIncome: totals.income,
                totalExpenses: totals.expenses,
                netBalance: totals.income - totals.expenses,
                transactionCount,
                categoryBreakdown
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to generate monthly report:', error);
            }
            throw new Error(`Failed to generate monthly report: ${error}`);
        }
    }

    /**
     * Generate yearly financial report
     * Requirements: 7.2
     */
    public async generateYearlyReport(year: number): Promise<YearlyReport> {
        try {
            // Validate input parameters
            this.validateYear(year);

            // Create date range for the specified year
            const startDate = `${year}-01-01`;
            const endDate = `${year}-12-31`;

            // Get financial totals for the year
            const totals = await this.getFinancialTotals(startDate, endDate);

            // Get monthly data for the year
            const monthlyData = await this.getMonthlyData(year);

            // Get top categories for the year (expense categories only)
            const topCategories = await this.getTopCategories(startDate, endDate, 10);

            return {
                year,
                totalIncome: totals.income,
                totalExpenses: totals.expenses,
                netBalance: totals.income - totals.expenses,
                monthlyData,
                topCategories
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to generate yearly report:', error);
            }
            throw new Error(`Failed to generate yearly report: ${error}`);
        }
    }

    /**
     * Get category breakdown for a specific date range
     * Requirements: 7.3
     */
    public async getCategoryBreakdown(startDate: string, endDate: string): Promise<CategoryBreakdown[]> {
        try {
            // Validate date parameters
            this.validateDateRange(startDate, endDate);

            const sql = `
                SELECT 
                    t.category_id as categoryId,
                    c.name as categoryName,
                    SUM(t.amount) as amount,
                    COUNT(t.id) as transactionCount
                FROM transactions t
                JOIN categories c ON t.category_id = c.id
                WHERE t.date >= ? AND t.date <= ? AND t.type = 'expense'
                GROUP BY t.category_id, c.name
                ORDER BY amount DESC
            `;

            const rows = await databaseService.executeQuery(sql, [startDate, endDate]);

            // Calculate total amount for percentage calculations
            const totalAmount = rows.reduce((sum, row) => sum + (row.amount as number), 0);

            return rows.map(row => ({
                categoryId: row.categoryId as number,
                categoryName: row.categoryName as string,
                amount: row.amount as number,
                percentage: totalAmount > 0 ? Math.round(((row.amount as number) / totalAmount) * 10000) / 100 : 0,
                transactionCount: row.transactionCount as number
            }));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get category breakdown:', error);
            }
            throw new Error(`Failed to get category breakdown: ${error}`);
        }
    }

    /**
     * Export transactions to CSV format
     * Requirements: 7.4
     */
    public async exportTransactionsToCSV(filters?: TransactionFilters): Promise<string> {
        try {
            // Build query with optional filters
            let sql = `
                SELECT 
                    t.id,
                    t.type,
                    t.amount,
                    c.name as categoryName,
                    t.date,
                    t.note,
                    t.created_at as createdAt
                FROM transactions t
                JOIN categories c ON t.category_id = c.id
            `;

            const conditions: string[] = [];
            const params: (string | number)[] = [];

            // Apply filters if provided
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

            // Order by date descending
            sql += ' ORDER BY t.date DESC, t.id DESC';

            const rows = await databaseService.executeQuery(sql, params);

            // Generate CSV content
            const csvHeader = 'ID,Type,Amount,Category,Date,Note,Created At\n';
            const csvRows = rows.map(row => {
                const id = row.id;
                const type = row.type;
                const amount = row.amount;
                const categoryName = this.escapeCsvField(row.categoryName as string);
                const date = row.date;
                const note = this.escapeCsvField((row.note as string) || '');
                const createdAt = row.createdAt;

                return `${id},${type},${amount},${categoryName},${date},${note},${createdAt}`;
            }).join('\n');

            return csvHeader + csvRows;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to export transactions to CSV:', error);
            }
            throw new Error(`Failed to export transactions to CSV: ${error}`);
        }
    }

    /**
     * Get financial totals (income and expenses) for a date range
     */
    private async getFinancialTotals(startDate: string, endDate: string): Promise<{ income: number; expenses: number }> {
        try {
            const sql = `
                SELECT 
                    type,
                    SUM(amount) as total
                FROM transactions
                WHERE date >= ? AND date <= ?
                GROUP BY type
            `;

            const rows = await databaseService.executeQuery(sql, [startDate, endDate]);

            let income = 0;
            let expenses = 0;

            rows.forEach(row => {
                const total = row.total as number || 0;
                if (row.type === 'income') {
                    income = total;
                } else if (row.type === 'expense') {
                    expenses = total;
                }
            });

            return { income, expenses };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get financial totals:', error);
            }
            throw new Error(`Failed to get financial totals: ${error}`);
        }
    }

    /**
     * Get transaction count for a date range
     */
    private async getTransactionCount(startDate: string, endDate: string): Promise<number> {
        try {
            const sql = `
                SELECT COUNT(*) as count
                FROM transactions
                WHERE date >= ? AND date <= ?
            `;

            const rows = await databaseService.executeQuery(sql, [startDate, endDate]);
            return rows[0]?.count as number || 0;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get transaction count:', error);
            }
            throw new Error(`Failed to get transaction count: ${error}`);
        }
    }

    /**
     * Get monthly data for a specific year
     */
    private async getMonthlyData(year: number): Promise<MonthlyData[]> {
        try {
            const monthlyData: MonthlyData[] = [];

            // Generate data for each month of the year
            for (let month = 1; month <= 12; month++) {
                const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
                const lastDay = new Date(year, month, 0).getDate();
                const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;

                const totals = await this.getFinancialTotals(startDate, endDate);

                monthlyData.push({
                    month,
                    income: totals.income,
                    expenses: totals.expenses,
                    balance: totals.income - totals.expenses
                });
            }

            return monthlyData;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get monthly data:', error);
            }
            throw new Error(`Failed to get monthly data: ${error}`);
        }
    }

    /**
     * Get top categories by spending amount (expense categories only)
     */
    private async getTopCategories(startDate: string, endDate: string, limit: number = 10): Promise<CategoryBreakdown[]> {
        try {
            const sql = `
                SELECT 
                    t.category_id as categoryId,
                    c.name as categoryName,
                    SUM(t.amount) as amount,
                    COUNT(t.id) as transactionCount
                FROM transactions t
                JOIN categories c ON t.category_id = c.id
                WHERE t.date >= ? AND t.date <= ? AND t.type = 'expense'
                GROUP BY t.category_id, c.name
                ORDER BY amount DESC
                LIMIT ?
            `;

            const rows = await databaseService.executeQuery(sql, [startDate, endDate, limit]);

            // Calculate total expenses for percentage calculations
            const totalExpenses = rows.reduce((sum, row) => sum + (row.amount as number), 0);

            return rows.map(row => ({
                categoryId: row.categoryId as number,
                categoryName: row.categoryName as string,
                amount: row.amount as number,
                percentage: totalExpenses > 0 ? Math.round(((row.amount as number) / totalExpenses) * 10000) / 100 : 0,
                transactionCount: row.transactionCount as number
            }));
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get top categories:', error);
            }
            throw new Error(`Failed to get top categories: ${error}`);
        }
    }

    /**
     * Escape CSV field to handle commas, quotes, and newlines
     */
    private escapeCsvField(field: string): string {
        if (!field) return '';

        // If field contains comma, quote, or newline, wrap in quotes and escape internal quotes
        if (field.includes(',') || field.includes('"') || field.includes('\n') || field.includes('\r')) {
            return `"${field.replace(/"/g, '""')}"`;
        }

        return field;
    }

    /**
     * Validate month and year parameters
     */
    private validateMonthYear(month: number, year: number): void {
        if (!Number.isInteger(month) || month < 1 || month > 12) {
            throw new Error('Month must be an integer between 1 and 12');
        }

        this.validateYear(year);
    }

    /**
     * Validate year parameter
     */
    private validateYear(year: number): void {
        if (!Number.isInteger(year) || year < 1900 || year > 2100) {
            throw new Error('Year must be an integer between 1900 and 2100');
        }
    }

    /**
     * Validate date range parameters
     */
    private validateDateRange(startDate: string, endDate: string): void {
        if (!startDate || typeof startDate !== 'string') {
            throw new Error('Start date is required and must be a string');
        }

        if (!endDate || typeof endDate !== 'string') {
            throw new Error('End date is required and must be a string');
        }

        // Basic date format validation
        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
            throw new Error('Start date must be in YYYY-MM-DD format');
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            throw new Error('End date must be in YYYY-MM-DD format');
        }

        // Validate that start date is not after end date
        if (startDate > endDate) {
            throw new Error('Start date cannot be after end date');
        }
    }
}

// Export singleton instance
export const reportService = ReportService.getInstance();