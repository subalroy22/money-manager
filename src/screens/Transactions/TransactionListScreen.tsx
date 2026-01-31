// Transaction list screen with filtering
// Requirements: 5.1, 5.2, 5.3, 5.4, 5.5

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { format } from 'date-fns';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import {
  Container,
  LoadingSpinner,
  ErrorMessage,
  EmptyState,
  AppButton,
  AppSelect,
  AppDatePicker,
  FloatingActionButton,
} from '@/components/common';
import { TransactionForm } from '@/components/forms';
import { Transaction, TransactionFilters, Category } from '@/models';
import { transactionService } from '@/services/transaction';
import { categoryService } from '@/services/category';

const TransactionListScreen: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [selectedTransactionId, setSelectedTransactionId] = useState<
    number | undefined
  >(undefined);

  // Filter state
  const [filters, setFilters] = useState<TransactionFilters>({});
  const [tempFilters, setTempFilters] = useState<TransactionFilters>({});

  // Get category icon based on category name and type
  const getCategoryIcon = (categoryName: string, type: string): string => {
    const lowerName = categoryName.toLowerCase();

    if (type === 'income') {
      if (lowerName.includes('salary')) return 'briefcase';
      if (lowerName.includes('freelance')) return 'laptop';
      if (lowerName.includes('investment')) return 'trending-up';
      if (lowerName.includes('gift')) return 'gift';
      return 'cash';
    }

    // Expense icons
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

  // Load transactions and categories
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [transactionsData, categoriesData] = await Promise.all([
        transactionService.getTransactions(filters),
        categoryService.getCategories(),
      ]);

      setTransactions(transactionsData);
      setCategories(categoriesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApplyFilters = () => {
    setFilters(tempFilters);
    setFilterModalVisible(false);
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setFilters({});
    setFilterModalVisible(false);
  };

  const hasActiveFilters = () => {
    return !!(
      filters.type ||
      filters.categoryIds?.length ||
      filters.startDate ||
      filters.endDate
    );
  };

  const handleAddTransaction = () => {
    setSelectedTransactionId(undefined);
    setFormModalVisible(true);
  };

  const handleEditTransaction = (transactionId: number) => {
    setSelectedTransactionId(transactionId);
    setFormModalVisible(true);
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    Alert.alert(
      'Delete Transaction',
      `Are you sure you want to delete this ${transaction.type} transaction of $${transaction.amount.toFixed(2)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await transactionService.deleteTransaction(transaction.id);
              loadData();
            } catch (err) {
              Alert.alert(
                'Error',
                err instanceof Error ? err.message : 'Failed to delete transaction'
              );
            }
          },
        },
      ]
    );
  };

  const handleFormSuccess = () => {
    setFormModalVisible(false);
    setSelectedTransactionId(undefined);
    loadData();
  };

  const handleFormCancel = () => {
    setFormModalVisible(false);
    setSelectedTransactionId(undefined);
  };

  const renderTransactionItem = ({ item }: { item: Transaction }) => {
    const isIncome = item.type === 'income';

    const renderRightActions = (
      _progress: Animated.AnimatedInterpolation<number>,
      dragX: Animated.AnimatedInterpolation<number>
    ) => {
      const scale = dragX.interpolate({
        inputRange: [-100, 0],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      });

      return (
        <TouchableOpacity
          style={styles.deleteAction}
          onPress={() => handleDeleteTransaction(item)}
        >
          <Animated.View style={{ transform: [{ scale }] }}>
            <Ionicons name="trash" size={24} color="#FFFFFF" />
          </Animated.View>
        </TouchableOpacity>
      );
    };

    return (
      <Swipeable
        renderRightActions={renderRightActions}
        overshootRight={false}
        friction={2}
      >
        <TouchableOpacity
          style={styles.transactionItem}
          onPress={() => handleEditTransaction(item.id)}
          activeOpacity={0.7}
        >
          <View style={styles.transactionLeft}>
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: isIncome ? '#E8F5E9' : '#FFEBEE' },
              ]}
            >
              <Ionicons
                name={getCategoryIcon(item.categoryName, item.type) as any}
                size={24}
                color={isIncome ? '#4CAF50' : '#f44336'}
              />
            </View>
            <View style={styles.transactionInfo}>
              <Text style={styles.categoryName}>{item.categoryName}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.transactionDate}>
                  {format(new Date(item.date), 'MMM dd, yyyy')}
                </Text>
                {item.note && (
                  <>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.note} numberOfLines={1}>
                      {item.note}
                    </Text>
                  </>
                )}
              </View>
            </View>
          </View>
          <View style={styles.transactionRight}>
            <Text
              style={[
                styles.amount,
                { color: isIncome ? '#4CAF50' : '#f44336' },
              ]}
            >
              {isIncome ? '+' : '-'}{item.amount.toFixed(2)}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  const renderFilterModal = () => (
    <Modal
      visible={filterModalVisible}
      transparent
      animationType="slide"
      onRequestClose={() => setFilterModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Transactions</Text>
            <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
              <Ionicons name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.filterForm}>
            {/* Transaction Type Filter */}
            <AppSelect
              label="Transaction Type"
              placeholder="All Types"
              value={tempFilters.type}
              options={[
                { label: 'All Types', value: '' },
                { label: 'Income', value: 'income' },
                { label: 'Expense', value: 'expense' },
              ]}
              onSelect={(value) =>
                setTempFilters({
                  ...tempFilters,
                  type: value ? (value as 'income' | 'expense') : undefined,
                })
              }
            />

            {/* Category Filter */}
            <AppSelect
              label="Category"
              placeholder="All Categories"
              value={tempFilters.categoryIds?.[0]}
              options={[
                { label: 'All Categories', value: '' },
                ...categories.map((cat) => ({
                  label: cat.name,
                  value: cat.id,
                })),
              ]}
              onSelect={(value) =>
                setTempFilters({
                  ...tempFilters,
                  categoryIds: value ? [value as number] : undefined,
                })
              }
            />

            {/* Date Range Filters */}
            <AppDatePicker
              label="Start Date"
              value={tempFilters.startDate ? new Date(tempFilters.startDate) : new Date()}
              onChange={(date) =>
                setTempFilters({
                  ...tempFilters,
                  startDate: format(date, 'yyyy-MM-dd')
                })
              }
            />

            <AppDatePicker
              label="End Date"
              value={tempFilters.endDate ? new Date(tempFilters.endDate) : new Date()}
              onChange={(date) =>
                setTempFilters({
                  ...tempFilters,
                  endDate: format(date, 'yyyy-MM-dd')
                })
              }
            />
          </ScrollView>

          <View style={styles.modalActions}>
            <AppButton
              title="Clear Filters"
              onPress={handleClearFilters}
              variant="outline"
              style={styles.modalButton}
            />
            <AppButton
              title="Apply Filters"
              onPress={handleApplyFilters}
              variant="primary"
              style={styles.modalButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <Container>
        <LoadingSpinner />
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <ErrorMessage message={error} onRetry={loadData} />
      </Container>
    );
  }

  return (
    <Container>
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => {
            setTempFilters(filters);
            setFilterModalVisible(true);
          }}
        >
          <Ionicons
            name="filter"
            size={20}
            color={hasActiveFilters() ? COLORS.primary : COLORS.text}
          />
          {hasActiveFilters() && <View style={styles.filterBadge} />}
        </TouchableOpacity>
      </View>

      {hasActiveFilters() && (
        <View style={styles.activeFiltersContainer}>
          <Text style={styles.activeFiltersText}>Filters active</Text>
          <TouchableOpacity onPress={handleClearFilters}>
            <Text style={styles.clearFiltersText}>Clear all</Text>
          </TouchableOpacity>
        </View>
      )}

      {transactions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon="receipt-outline"
            title="No Transactions Found"
            message={
              hasActiveFilters()
                ? 'No transactions match your filter criteria. Try adjusting your filters.'
                : 'Start tracking your finances by adding your first transaction.'
            }
            actionText={!hasActiveFilters() ? 'Add Transaction' : undefined}
            onAction={!hasActiveFilters() ? handleAddTransaction : undefined}
          />
        </View>
      ) : (
        <View style={styles.listContainer}>
          <FlatList
            data={transactions}
            renderItem={renderTransactionItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </View>
      )}

      {/* Floating Action Button */}
      {transactions.length > 0 && (
        <FloatingActionButton onPress={handleAddTransaction} />
      )}

      {renderFilterModal()}

      {/* Transaction Form Modal */}
      <Modal
        visible={formModalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleFormCancel}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={handleFormCancel}
          />
          <View style={styles.modalContent}>
            <TransactionForm
              transactionId={selectedTransactionId}
              onSuccess={handleFormSuccess}
              onCancel={handleFormCancel}
            />
          </View>
        </View>
      </Modal>
    </Container>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  filterButton: {
    padding: SPACING.sm,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  activeFiltersContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: `${COLORS.primary}10`,
  },
  activeFiltersText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  clearFiltersText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  listContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  listContent: {
    paddingBottom: SPACING.xl + 60,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  transactionInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionDate: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dot: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginHorizontal: 6,
  },
  note: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    flex: 1,
  },
  transactionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  amount: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  separator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginLeft: SPACING.md + 48 + SPACING.sm,
  },
  deleteAction: {
    backgroundColor: '#f44336',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  filterForm: {
    padding: SPACING.lg,
  },
  modalActions: {
    flexDirection: 'row',
    padding: SPACING.lg,
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  modalButton: {
    flex: 1,
  },
});

export default TransactionListScreen;
