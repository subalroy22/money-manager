import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import { Card } from '@/components/common';
import { MonthlyData } from '@/models';

interface TrendLineChartProps {
    monthlyData: MonthlyData[];
    title?: string;
}

/**
 * TrendLineChart displays a line chart showing financial trends over time
 * Requirements: 7.5
 */
const TrendLineChart: React.FC<TrendLineChartProps> = ({
    monthlyData,
    title = 'Financial Trends',
}) => {
    const screenWidth = Dimensions.get('window').width;
    const chartWidth = screenWidth - SPACING.md * 4;

    const formatCurrency = (value: number): string => {
        if (value >= 1000) {
            return `${(value / 1000).toFixed(1)}k`;
        }
        return `${value.toFixed(0)}`;
    };

    const getMonthLabel = (month: number): string => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return months[month - 1];
    };

    // Show empty state if no data
    if (monthlyData.length === 0) {
        return (
            <Card style={styles.container}>
                <Text style={styles.title}>{title}</Text>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No data available</Text>
                    <Text style={styles.emptySubtext}>
                        Add transactions to see your financial trends
                    </Text>
                </View>
            </Card>
        );
    }

    // Prepare data for line chart
    const labels = monthlyData.map((data) => getMonthLabel(data.month));
    const incomeData = monthlyData.map((data) => data.income);
    const expenseData = monthlyData.map((data) => data.expenses);
    const balanceData = monthlyData.map((data) => data.balance);

    const data = {
        labels,
        datasets: [
            {
                data: incomeData,
                color: (opacity = 1) => `rgba(52, 199, 89, ${opacity})`, // Green for income
                strokeWidth: 2,
            },
            {
                data: expenseData,
                color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})`, // Red for expenses
                strokeWidth: 2,
            },
            {
                data: balanceData,
                color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`, // Blue for balance
                strokeWidth: 2,
            },
        ],
        legend: ['Income', 'Expenses', 'Balance'],
    };

    const chartConfig = {
        backgroundColor: COLORS.surface,
        backgroundGradientFrom: COLORS.surface,
        backgroundGradientTo: COLORS.surface,
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        style: {
            borderRadius: 16,
        },
        propsForBackgroundLines: {
            strokeDasharray: '',
            stroke: COLORS.border,
            strokeWidth: 1,
        },
        propsForLabels: {
            fontSize: FONT_SIZES.xs,
        },
        formatYLabel: formatCurrency,
    };

    return (
        <Card style={styles.container}>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.chartContainer}>
                <LineChart
                    data={data}
                    width={chartWidth}
                    height={220}
                    chartConfig={chartConfig}
                    bezier
                    style={styles.chart}
                    withInnerLines={true}
                    withOuterLines={true}
                    withVerticalLines={false}
                    withHorizontalLines={true}
                    withDots={true}
                    withShadow={false}
                    segments={4}
                />
            </View>
            <View style={styles.legendContainer}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
                    <Text style={styles.legendText}>Income</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: COLORS.error }]} />
                    <Text style={styles.legendText}>Expenses</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: COLORS.primary }]} />
                    <Text style={styles.legendText}>Balance</Text>
                </View>
            </View>
        </Card>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: SPACING.md,
    },
    title: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '600',
        color: COLORS.text,
        marginBottom: SPACING.md,
    },
    chartContainer: {
        alignItems: 'center',
        marginVertical: SPACING.sm,
    },
    chart: {
        borderRadius: 16,
    },
    legendContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginTop: SPACING.md,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    legendDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
        marginRight: SPACING.xs,
    },
    legendText: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.text,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: SPACING.xl,
    },
    emptyText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.textSecondary,
        marginBottom: SPACING.xs,
    },
    emptySubtext: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
});

export default TrendLineChart;
