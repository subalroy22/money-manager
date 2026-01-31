import { transactionService } from '../transaction/TransactionService';
import { categoryService } from '../category/CategoryService';
import { DashboardData, CategoryBreakdown } from '../../models';
import { startOfMonth, endOfMonth, format } from 'date-fns';

/**
 * DashboardService handles dashboard-specific business logic and data aggregation.
 * 
 * This service provides:
 * - Monthly financial overview calculations
 * - Recent transactions retrieval
 * - Category breakdown for current month
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4
 */
export class DashboardService {
    private static instance: DashboardService;

    private constructor() { }

    /**
     * Get singleton instance of DashboardService
     */
    public static getInstance(): DashboardService {
        if (!DashboardService.instance) {
            DashboardService.instance = new DashboardService();
        }
        return DashboardService.instance;
    }

    /**
     * Get complete dashboard data for the current month
     * Requirements: 4.1, 4.2, 4.3, 4.4
     */
    public async getDashboardData(): Promise<DashboardData> {
        try {
            const now = new Date();
            const monthStart = startOfMonth(now);
            const monthEnd = endOfMonth(now);

            const startDate = format(monthStart, 'yyyy-MM-dd');
            const endDate = format(monthEnd, 'yyyy-MM-dd');

            // Get monthly totals
            const totals = await transactionService.getTotalsByType(startDate, endDate);

            // Get recent transactions (last 10)
            const recentTransactions = await transactionService.getRecentTransactions(10);

            // Get category breakdown for current month
            const categoryBreakdown = await this.getCategoryBreakdown(startDate, endDate);

            return {
                currentMonth: {
                    totalIncome: totals.income,
                    totalExpenses: totals.expense,
                    netBalance: totals.income - totals.expense,
                },
                recentTransactions,
                categoryBreakdown,
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get dashboard data:', error);
            }
            throw new Error(`Failed to retrieve dashboard data: ${error}`);
        }
    }

    /**
     * Get category breakdown for a specific date range
     * Requirements: 4.6
     */
    private async getCategoryBreakdown(startDate: string, endDate: string): Promise<CategoryBreakdown[]> {
        try {
            // Get all expense transactions for the period
            const transactions = await transactionService.getTransactions({
                type: 'expense',
                startDate,
                endDate,
            });

            if (transactions.length === 0) {
                return [];
            }

            // Calculate total expenses
            const totalExpenses = transactions.reduce((sum, t) => sum + t.amount, 0);

            // Group by category
            const categoryMap = new Map<number, { name: string; amount: number; count: number }>();

            transactions.forEach(transaction => {
                const existing = categoryMap.get(transaction.categoryId);
                if (existing) {
                    existing.amount += transaction.amount;
                    existing.count += 1;
                } else {
                    categoryMap.set(transaction.categoryId, {
                        name: transaction.categoryName,
                        amount: transaction.amount,
                        count: 1,
                    });
                }
            });

            // Convert to CategoryBreakdown array
            const breakdown: CategoryBreakdown[] = Array.from(categoryMap.entries()).map(
                ([categoryId, data]) => ({
                    categoryId,
                    categoryName: data.name,
                    amount: data.amount,
                    percentage: totalExpenses > 0 ? (data.amount / totalExpenses) * 100 : 0,
                    transactionCount: data.count,
                })
            );

            // Sort by amount descending
            breakdown.sort((a, b) => b.amount - a.amount);

            return breakdown;
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get category breakdown:', error);
            }
            throw new Error(`Failed to calculate category breakdown: ${error}`);
        }
    }

    /**
     * Get monthly overview for a specific month
     * Requirements: 4.1, 4.2, 4.3
     */
    public async getMonthlyOverview(month: number, year: number): Promise<{
        totalIncome: number;
        totalExpenses: number;
        netBalance: number;
    }> {
        try {
            const monthStart = new Date(year, month - 1, 1);
            const monthEnd = endOfMonth(monthStart);

            const startDate = format(monthStart, 'yyyy-MM-dd');
            const endDate = format(monthEnd, 'yyyy-MM-dd');

            const totals = await transactionService.getTotalsByType(startDate, endDate);

            return {
                totalIncome: totals.income,
                totalExpenses: totals.expense,
                netBalance: totals.income - totals.expense,
            };
        } catch (error) {
            if (__DEV__) {
                console.error('Failed to get monthly overview:', error);
            }
            throw new Error(`Failed to retrieve monthly overview: ${error}`);
        }
    }
}

// Export singleton instance
export const dashboardService = DashboardService.getInstance();
