import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { PieChart } from 'react-native-chart-kit';
import { COLORS, SPACING, FONT_SIZES, CHART_COLORS } from '@/constants';
import { CategoryBreakdown } from '@/models';

interface CategoryPieChartProps {
    categoryBreakdown: CategoryBreakdown[];
    maxCategories?: number;
}

/**
 * CategoryPieChart displays a pie chart showing category-wise spending breakdown
 * Requirements: 4.6
 */
const CategoryPieChart: React.FC<CategoryPieChartProps> = ({
    categoryBreakdown,
    maxCategories = 5,
}) => {
    const screenWidth = Dimensions.get('window').width;
    const chartWidth = screenWidth - SPACING.md * 4;

    const formatCurrency = (value: number): string => {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value);
    };

    // Show empty state if no data
    if (categoryBreakdown.length === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>Spending by Category</Text>
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No expenses yet</Text>
                    <Text style={styles.emptySubtext}>
                        Add expense transactions to see breakdown
                    </Text>
                </View>
            </View>
        );
    }

    // Take top N categories and group the rest as "Other"
    let chartData = [...categoryBreakdown];
    let otherAmount = 0;
    let otherPercentage = 0;

    if (chartData.length > maxCategories) {
        const topCategories = chartData.slice(0, maxCategories);
        const otherCategories = chartData.slice(maxCategories);

        otherAmount = otherCategories.reduce((sum, cat) => sum + cat.amount, 0);
        otherPercentage = otherCategories.reduce((sum, cat) => sum + cat.percentage, 0);

        chartData = topCategories;

        if (otherAmount > 0) {
            chartData.push({
                categoryId: -1,
                categoryName: 'Other',
                amount: otherAmount,
                percentage: otherPercentage,
                transactionCount: otherCategories.reduce((sum, cat) => sum + cat.transactionCount, 0),
            });
        }
    }

    // Prepare data for pie chart
    const pieData = chartData.map((category, index) => ({
        name: category.categoryName,
        amount: category.amount,
        percentage: category.percentage,
        color: CHART_COLORS[index % CHART_COLORS.length],
        legendFontColor: COLORS.text,
        legendFontSize: FONT_SIZES.sm,
    }));

    const chartConfig = {
        backgroundColor: '#FFFFFF',
        backgroundGradientFrom: '#FFFFFF',
        backgroundGradientTo: '#FFFFFF',
        color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
        labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    };

    const totalAmount = chartData.reduce((sum, cat) => sum + cat.amount, 0);

    return (
        <View style={styles.container}>
            <View style={styles.headerRow}>
                <Text style={styles.title}>Spending by Category</Text>
                <View style={styles.totalBadge}>
                    <Text style={styles.totalText}>{formatCurrency(totalAmount)}</Text>
                </View>
            </View>
            <View style={styles.chartContainer}>
                <PieChart
                    data={pieData}
                    width={chartWidth}
                    height={200}
                    chartConfig={chartConfig}
                    accessor="amount"
                    backgroundColor="transparent"
                    paddingLeft="15"
                    center={[10, 0]}
                    absolute={false}
                    hasLegend={false}
                />
            </View>
            <View style={styles.legendContainer}>
                {chartData.map((category, index) => (
                    <View key={category.categoryId}>
                        <View style={styles.legendItem}>
                            <View
                                style={[
                                    styles.legendDot,
                                    { backgroundColor: CHART_COLORS[index % CHART_COLORS.length] },
                                ]}
                            />
                            <View style={styles.legendTextContainer}>
                                <View style={styles.legendRow}>
                                    <Text style={styles.legendName} numberOfLines={1}>
                                        {category.categoryName}
                                    </Text>
                                    <Text style={styles.legendPercentage}>
                                        {category.percentage.toFixed(1)}%
                                    </Text>
                                </View>
                                <Text style={styles.legendValue}>
                                    {formatCurrency(category.amount)}
                                </Text>
                            </View>
                        </View>
                        {index < chartData.length - 1 && <View style={styles.separator} />}
                    </View>
                ))}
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
    totalBadge: {
        backgroundColor: '#FFF3E0',
        paddingHorizontal: SPACING.sm,
        paddingVertical: 4,
        borderRadius: 12,
    },
    totalText: {
        fontSize: FONT_SIZES.xs,
        fontWeight: '600',
        color: '#F57C00',
    },
    chartContainer: {
        alignItems: 'center',
        marginVertical: SPACING.xs,
    },
    legendContainer: {
        marginTop: SPACING.md,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.sm,
    },
    legendDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        marginRight: SPACING.sm,
    },
    legendTextContainer: {
        flex: 1,
    },
    legendRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    legendName: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.text,
        fontWeight: '600',
        flex: 1,
    },
    legendPercentage: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.text,
        fontWeight: '700',
        marginLeft: SPACING.xs,
    },
    legendValue: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    separator: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginLeft: 14 + SPACING.sm,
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

export default CategoryPieChart;
