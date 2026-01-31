import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { COLORS, SPACING } from '@/constants';
import { Container, LoadingSpinner, ErrorMessage } from '@/components/common';
import { MonthlyOverview, RecentTransactionsList } from '@/components/dashboard';
import { IncomeExpenseChart, CategoryPieChart } from '@/components/charts';
import { dashboardService } from '@/services/dashboard';
import { DashboardData, Transaction } from '@/models';

/**
 * DashboardScreen displays the main financial overview
 * Requirements: 4.1, 4.2, 4.3, 4.4
 */
const DashboardScreen: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      setError(null);
      const data = await dashboardService.getDashboardData();
      setDashboardData(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load dashboard data';
      setError(errorMessage);
      if (__DEV__) {
        console.error('Dashboard load error:', err);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadDashboardData();
  }, [loadDashboardData]);

  const handleTransactionPress = useCallback((transaction: Transaction) => {
    // TODO: Navigate to transaction detail or edit screen
    if (__DEV__) {
      console.log('Transaction pressed:', transaction);
    }
  }, []);

  if (isLoading) {
    return (
      <Container>
        <View style={styles.centerContainer}>
          <LoadingSpinner size="large" />
        </View>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <View style={styles.centerContainer}>
          <ErrorMessage message={error} onRetry={loadDashboardData} />
        </View>
      </Container>
    );
  }

  if (!dashboardData) {
    return (
      <Container>
        <View style={styles.centerContainer}>
          <ErrorMessage message="No data available" onRetry={loadDashboardData} />
        </View>
      </Container>
    );
  }

  return (
    <Container>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        <MonthlyOverview
          totalIncome={dashboardData.currentMonth.totalIncome || 0}
          totalExpenses={dashboardData.currentMonth.totalExpenses || 0}
          netBalance={dashboardData.currentMonth.netBalance || 0}
        />

        <IncomeExpenseChart
          income={dashboardData.currentMonth.totalIncome || 0}
          expenses={dashboardData.currentMonth.totalExpenses || 0}
        />

        <CategoryPieChart categoryBreakdown={dashboardData.categoryBreakdown} />

        <RecentTransactionsList
          transactions={dashboardData.recentTransactions}
          onTransactionPress={handleTransactionPress}
        />
      </ScrollView>
    </Container>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  contentContainer: {
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: SPACING.md,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: '#F5F7FA',
  },
});

export default DashboardScreen;
