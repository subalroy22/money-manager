import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';

interface IncomeExpenseChartProps {
    income: number;
    expenses: number;
}

/**
 * IncomeExpenseChart displays a bar chart comparing income vs expenses
 * Requirements: 4.5
 */
const IncomeExpenseChart: React.FC<IncomeExpenseChartProps> = ({
    income = 0,
    expenses = 0,
}) => {
    const screenWidth = Dimensions.get('window').width;
    const chartWidth = screenWidth - SPACING.md * 4;

    const formatCurrency = (value: number): string => {
        const numValue = Number(value) || 0;
        if (numValue >= 1000000) {
            return `${(numValue / 1000000).toFixed(1)}M`;
        }
        if (numValue >= 1000) {
            return `${(numValue / 1000).toFixed(1)}K`;
        }
        return `${numValue.toFixed(0)}`;
    };

    // Ensure we have valid numbers
    const validIncome = Number(income) || 0;
    const validExpenses = Number(expenses) || 0;

    // Chart library needs at least some data to render properly
    const chartIncome = validIncome === 0 && validExpenses > 0 ? 0.01 : validIncome;
    const chartExpenses = validExpenses === 0 && validIncome > 0 ? 0.01 : validExpenses;

    const data = {
        labels: ['Income', 'Expenses'],
        datasets: [
            {
                data: [chartIncome, chartExpenses],
                colors: [
                    () => '#4CAF50',
                    () => '#f44336',
                ],
            },
        ],
    };

    const chartConfig = {
        backgroundColor: '#FFFFFF',
        backgroundGradientFrom: '#FFFFFF',
        backgroundGradientTo: '#FFFFFF',
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(0, 0, 0, ${opacity * 0.8})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity * 0.6})`,
        style: {
            borderRadius: 16,
        },
        propsForBackgroundLines: {
            strokeDasharray: '',
            stroke: '#F0F0F0',
            strokeWidth: 1,
        },
        propsForLabels: {
            fontSize: FONT_SIZES.sm,
            fontWeight: '600',
        },
        formatYLabel: formatCurrency,
        barPercentage: 0.6,
    };

    // Show empty state if no data
    if (validIncome === 0 && validExpenses === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Income vs Expenses</Text>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No data available</Text>
                    <Text style={styles.emptySubtext}>
                        Add transactions to see your comparison
                    </Text>
                </View>
            </View>
        );
    }

    const savingsRate = validIncome > 0
        ? ((validIncome - validExpenses) / validIncome * 100).toFixed(1)
        : '0.0';

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>Income vs Expenses</Text>
                <View style={styles.savingsBadge}>
                    <Text style={styles.savingsText}>{savingsRate}% saved</Text>
                </View>
            </View>
            <View style={styles.chartContainer}>
                <BarChart
                    data={data}
                    width={chartWidth}
                    height={200}
                    chartConfig={chartConfig}
                    verticalLabelRotation={0}
                    fromZero
                    showBarTops={false}
                    withInnerLines={true}
                    segments={4}
                    style={styles.chart}
                    withCustomBarColorFromData={true}
                    flatColor={true}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFFFFF',
        padding: SPACING.md,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        borderRadius: 8,
        marginBottom: SPACING.md,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    title: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
    },
    savingsBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: SPACING.sm,
        paddingVertical: 4,
        borderRadius: 12,
    },
    savingsText: {
        fontSize: FONT_SIZES.xs,
        fontWeight: '600',
        color: '#4CAF50',
    },
    chartContainer: {
        alignItems: 'center',
        marginVertical: SPACING.xs,
    },
    chart: {
        borderRadius: 16,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: SPACING.xl,
    },
    emptyText: {
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
    },
    emptySubtext: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
});

export default IncomeExpenseChart;
