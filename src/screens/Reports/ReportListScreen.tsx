import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { COLORS, SPACING, FONT_SIZES, CURRENCY } from '@/constants';
import { reportService } from '@/services/report';
import { MonthlyReport, YearlyReport } from '@/models';
import { Card, ErrorMessage, AppButton } from '@/components/common';
import { CategoryPieChart, TrendLineChart } from '@/components/charts';

type ReportType = 'monthly' | 'yearly';

const ReportListScreen: React.FC = () => {
  const [reportType, setReportType] = useState<ReportType>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const [yearlyReport, setYearlyReport] = useState<YearlyReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<boolean>(false);

  // Get category icon based on category name
  const getCategoryIcon = (categoryName: string): string => {
    const lowerName = categoryName.toLowerCase();

    // Expense icons (reports only show expenses in category breakdown)
    if (lowerName.includes('food') || lowerName.includes('dining')) return 'restaurant';
    if (lowerName.includes('transport')) return 'car';
    if (lowerName.includes('shopping')) return 'cart';
    if (lowerName.includes('entertainment')) return 'game-controller';
    if (lowerName.includes('bills') || lowerName.includes('utilities')) return 'receipt';
    if (lowerName.includes('health')) return 'medical';
    if (lowerName.includes('education')) return 'school';
    if (lowerName.includes('travel')) return 'airplane';
    if (lowerName.includes('home') || lowerName.includes('garden')) return 'home';
    return 'wallet';
  };

  useEffect(() => {
    loadReport();
  }, [reportType, selectedMonth, selectedYear]);

  const loadReport = async () => {
    try {
      setLoading(true);
      setError(null);

      if (reportType === 'monthly') {
        const report = await reportService.generateMonthlyReport(selectedMonth, selectedYear);
        setMonthlyReport(report);
      } else {
        const report = await reportService.generateYearlyReport(selectedYear);
        setYearlyReport(report);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number): string => {
    return amount.toFixed(2);
  };

  const getMonthName = (month: number): string => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[month - 1];
  };

  const handleExportCSV = async () => {
    try {
      setExporting(true);

      // Determine date range based on report type
      let startDate: string;
      let endDate: string;

      if (reportType === 'monthly') {
        startDate = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-01`;
        const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
        endDate = `${selectedYear}-${selectedMonth.toString().padStart(2, '0')}-${lastDay.toString().padStart(2, '0')}`;
      } else {
        startDate = `${selectedYear}-01-01`;
        endDate = `${selectedYear}-12-31`;
      }

      // Generate CSV content
      const csvContent = await reportService.exportTransactionsToCSV({
        startDate,
        endDate,
      });

      // Create filename
      const filename = reportType === 'monthly'
        ? `transactions_${selectedYear}_${selectedMonth.toString().padStart(2, '0')}.csv`
        : `transactions_${selectedYear}.csv`;

      // Save to file system using new API
      const file = new File(Paths.document, filename);
      await file.write(csvContent);

      // Check if sharing is available
      const isSharingAvailable = await Sharing.isAvailableAsync();

      if (isSharingAvailable) {
        // Share the file (this will show download/save options)
        await Sharing.shareAsync(file.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Transactions',
          UTI: 'public.comma-separated-values-text',
        });

        Alert.alert(
          'Export Successful',
          `CSV file has been exported. You can now save or share it.`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Export Successful',
          `File saved to: ${file.uri}\n\nYou can find it in your device's Documents folder.`,
          [{ text: 'OK' }]
        );
      }
    } catch (err) {
      Alert.alert(
        'Export Failed',
        err instanceof Error ? err.message : 'Failed to export transactions',
        [{ text: 'OK' }]
      );
    } finally {
      setExporting(false);
    }
  };

  const renderMonthSelector = () => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {months.map((month) => (
          <TouchableOpacity
            key={month}
            style={[
              styles.selectorButton,
              selectedMonth === month && styles.selectorButtonActive,
            ]}
            onPress={() => setSelectedMonth(month)}
          >
            <Text
              style={[
                styles.selectorButtonText,
                selectedMonth === month && styles.selectorButtonTextActive,
              ]}
            >
              {getMonthName(month).substring(0, 3)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  const renderYearSelector = () => {
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {years.map((year) => (
          <TouchableOpacity
            key={year}
            style={[
              styles.selectorButton,
              selectedYear === year && styles.selectorButtonActive,
            ]}
            onPress={() => setSelectedYear(year)}
          >
            <Text
              style={[
                styles.selectorButtonText,
                selectedYear === year && styles.selectorButtonTextActive,
              ]}
            >
              {year}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

  const renderMonthlyReport = () => {
    if (!monthlyReport) return null;

    return (
      <View>
        <Card style={styles.summaryCard}>
          <Text style={styles.reportTitle}>
            {getMonthName(monthlyReport.month)} {monthlyReport.year}
          </Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Income:</Text>
            <Text style={[styles.summaryValue, styles.incomeText]}>
              {formatCurrency(monthlyReport.totalIncome)}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Expenses:</Text>
            <Text style={[styles.summaryValue, styles.expenseText]}>
              {formatCurrency(monthlyReport.totalExpenses)}
            </Text>
          </View>

          <View style={[styles.summaryRow, styles.summaryRowTotal]}>
            <Text style={styles.summaryLabelBold}>Net Balance:</Text>
            <Text
              style={[
                styles.summaryValueBold,
                monthlyReport.netBalance >= 0 ? styles.incomeText : styles.expenseText,
              ]}
            >
              {formatCurrency(monthlyReport.netBalance)}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Transactions:</Text>
            <Text style={styles.summaryValue}>{monthlyReport.transactionCount}</Text>
          </View>
        </Card>

        {monthlyReport.categoryBreakdown.length > 0 && (
          <Card style={styles.categoryCard}>
            <Text style={styles.sectionTitle}>Category Breakdown</Text>
            {monthlyReport.categoryBreakdown.map((category) => (
              <View key={category.categoryId} style={styles.categoryRow}>
                <View style={styles.categoryLeft}>
                  <View style={styles.iconContainer}>
                    <Ionicons
                      name={getCategoryIcon(category.categoryName) as any}
                      size={24}
                      color="#f44336"
                    />
                  </View>
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName}>{category.categoryName}</Text>
                    <Text style={styles.categoryCount}>
                      {category.transactionCount} transaction{category.transactionCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <View style={styles.categoryAmount}>
                  <Text style={styles.categoryAmountText}>
                    {formatCurrency(category.amount)}
                  </Text>
                  <Text style={styles.categoryPercentage}>
                    {category.percentage.toFixed(1)}%
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}

        {monthlyReport.categoryBreakdown.length > 0 && (
          <CategoryPieChart
            categoryBreakdown={monthlyReport.categoryBreakdown}
            maxCategories={8}
          />
        )}
      </View>
    );
  };

  const renderYearlyReport = () => {
    if (!yearlyReport) return null;

    return (
      <View>
        <Card style={styles.summaryCard}>
          <Text style={styles.reportTitle}>{yearlyReport.year} Annual Report</Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Income:</Text>
            <Text style={[styles.summaryValue, styles.incomeText]}>
              {formatCurrency(yearlyReport.totalIncome)}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total Expenses:</Text>
            <Text style={[styles.summaryValue, styles.expenseText]}>
              {formatCurrency(yearlyReport.totalExpenses)}
            </Text>
          </View>

          <View style={[styles.summaryRow, styles.summaryRowTotal]}>
            <Text style={styles.summaryLabelBold}>Net Balance:</Text>
            <Text
              style={[
                styles.summaryValueBold,
                yearlyReport.netBalance >= 0 ? styles.incomeText : styles.expenseText,
              ]}
            >
              {formatCurrency(yearlyReport.netBalance)}
            </Text>
          </View>
        </Card>

        {yearlyReport.monthlyData.length > 0 && (
          <TrendLineChart
            monthlyData={yearlyReport.monthlyData}
            title="Monthly Trends"
          />
        )}

        {yearlyReport.monthlyData.length > 0 && (
          <Card style={styles.categoryCard}>
            <Text style={styles.sectionTitle}>Monthly Breakdown</Text>
            {yearlyReport.monthlyData.map((monthData) => (
              <View key={monthData.month} style={styles.monthlyDataRow}>
                <Text style={styles.monthDataMonth}>{getMonthName(monthData.month)}</Text>
                <View style={styles.monthDataValues}>
                  <Text style={[styles.monthDataValue, styles.incomeText]}>
                    {formatCurrency(monthData.income)}
                  </Text>
                  <Text style={[styles.monthDataValue, styles.expenseText]}>
                    {formatCurrency(monthData.expenses)}
                  </Text>
                  <Text
                    style={[
                      styles.monthDataValue,
                      monthData.balance >= 0 ? styles.incomeText : styles.expenseText,
                    ]}
                  >
                    {formatCurrency(monthData.balance)}
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}

        {yearlyReport.topCategories.length > 0 && (
          <CategoryPieChart
            categoryBreakdown={yearlyReport.topCategories}
            maxCategories={10}
          />
        )}

        {yearlyReport.topCategories.length > 0 && (
          <Card style={styles.categoryCard}>
            <Text style={styles.sectionTitle}>Top Expense Categories</Text>
            {yearlyReport.topCategories.map((category) => (
              <View key={category.categoryId} style={styles.categoryRow}>
                <View style={styles.categoryLeft}>
                  <View style={styles.iconContainer}>
                    <Ionicons
                      name={getCategoryIcon(category.categoryName) as any}
                      size={24}
                      color="#f44336"
                    />
                  </View>
                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName}>{category.categoryName}</Text>
                    <Text style={styles.categoryCount}>
                      {category.transactionCount} transaction{category.transactionCount !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <View style={styles.categoryAmount}>
                  <Text style={styles.categoryAmountText}>
                    {formatCurrency(category.amount)}
                  </Text>
                  <Text style={styles.categoryPercentage}>
                    {category.percentage.toFixed(1)}%
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, reportType === 'monthly' && styles.tabActive]}
            onPress={() => setReportType('monthly')}
          >
            <Text
              style={[styles.tabText, reportType === 'monthly' && styles.tabTextActive]}
            >
              Monthly
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, reportType === 'yearly' && styles.tabActive]}
            onPress={() => setReportType('yearly')}
          >
            <Text
              style={[styles.tabText, reportType === 'yearly' && styles.tabTextActive]}
            >
              Yearly
            </Text>
          </TouchableOpacity>
        </View>

        {reportType === 'monthly' && (
          <View style={styles.selectorRow}>
            <Text style={styles.selectorLabel}>Month</Text>
            {renderMonthSelector()}
          </View>
        )}

        <View style={styles.selectorRow}>
          <Text style={styles.selectorLabel}>Year</Text>
          {renderYearSelector()}
        </View>

        <View style={styles.exportButtonContainer}>
          <AppButton
            title={exporting ? 'Exporting...' : 'Export CSV'}
            onPress={handleExportCSV}
            disabled={exporting || loading}
            variant="secondary"
          />
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentScrollView} showsVerticalScrollIndicator={false}>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        )}

        {error && !loading && (
          <ErrorMessage message={error} onRetry={loadReport} />
        )}

        {!loading && !error && reportType === 'monthly' && renderMonthlyReport()}
        {!loading && !error && reportType === 'yearly' && renderYearlyReport()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: SPACING.md,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm + 2,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: 'transparent',
  },
  tabActive: {
    backgroundColor: COLORS.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  tabText: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  selectorRow: {
    marginBottom: SPACING.sm,
  },
  selectorLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scrollContent: {
    gap: SPACING.xs,
  },
  selectorButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorButtonActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  selectorButtonText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  selectorButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  exportButtonContainer: {
    marginTop: SPACING.sm,
  },
  content: {
    flex: 1,
  },
  contentScrollView: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  loadingContainer: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  reportTitle: {
    fontSize: FONT_SIZES.xl,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  summaryRowTotal: {
    borderTopWidth: 2,
    borderTopColor: '#E0E0E0',
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
  },
  summaryLabel: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  summaryLabelBold: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '700',
  },
  summaryValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
  },
  summaryValueBold: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
  },
  incomeText: {
    color: COLORS.success,
  },
  expenseText: {
    color: COLORS.error,
  },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
    marginBottom: 4,
  },
  categoryCount: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  categoryAmount: {
    alignItems: 'flex-end',
  },
  categoryAmountText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryPercentage: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  monthlyDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  monthDataMonth: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontWeight: '600',
    width: 90,
  },
  monthDataValues: {
    flexDirection: 'row',
    gap: SPACING.md,
    flex: 1,
    justifyContent: 'flex-end',
  },
  monthDataValue: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    width: 70,
    textAlign: 'right',
  },
});

export default ReportListScreen;
