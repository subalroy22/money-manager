// Budget management screen
// Requirements: 6.2, 6.3

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import {
  Container,
  LoadingSpinner,
  ErrorMessage,
  EmptyState,
  Card,
  FloatingActionButton,
} from '@/components/common';
import { BudgetForm } from '@/components/forms';
import { BudgetUsage } from '@/models';
import { budgetService } from '@/services/budget';

const BudgetListScreen: React.FC = () => {
  const [budgetUsages, setBudgetUsages] = useState<BudgetUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [selectedBudgetId, setSelectedBudgetId] = useState<number | undefined>(
    undefined
  );

  // Load budget usages for current month
  const loadBudgetUsages = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const usages = await budgetService.getCurrentMonthBudgetUsage();
      setBudgetUsages(usages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load budget usages'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBudgetUsages();
  }, [loadBudgetUsages]);

  const handleAddBudget = () => {
    setSelectedBudgetId(undefined);
    setFormModalVisible(true);
  };

  const handleEditBudget = (budgetId: number) => {
    setSelectedBudgetId(budgetId);
    setFormModalVisible(true);
  };

  const handleDeleteBudget = (budgetUsage: BudgetUsage) => {
    Alert.alert(
      'Delete Budget',
      `Are you sure you want to delete the budget for "${budgetUsage.categoryName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await budgetService.deleteBudget(budgetUsage.budgetId);
              loadBudgetUsages();
            } catch (err) {
              Alert.alert(
                'Error',
                err instanceof Error ? err.message : 'Failed to delete budget'
              );
            }
          },
        },
      ]
    );
  };

  const handleFormSuccess = () => {
    setFormModalVisible(false);
    setSelectedBudgetId(undefined);
    loadBudgetUsages();
  };

  const handleFormCancel = () => {
    setFormModalVisible(false);
    setSelectedBudgetId(undefined);
  };

  const formatCurrency = (amount: number): string => {
    return amount.toFixed(2);
  };

  const getProgressColor = (percentageUsed: number, isOverBudget: boolean): string => {
    if (isOverBudget) return COLORS.error;
    if (percentageUsed >= 90) return COLORS.warning;
    if (percentageUsed >= 75) return COLORS.secondary;
    return COLORS.success;
  };

  const getCategoryIcon = (categoryName: string): keyof typeof Ionicons.glyphMap => {
    const lowerName = categoryName.toLowerCase();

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

  const renderBudgetItem = ({ item }: { item: BudgetUsage }) => {
    const progressColor = getProgressColor(item.percentageUsed, item.isOverBudget);
    const progressWidth = Math.min(item.percentageUsed, 100);
    const icon = getCategoryIcon(item.categoryName);

    return (
      <Card style={styles.budgetCard} fullWidth>
        <TouchableOpacity
          onPress={() => handleEditBudget(item.budgetId)}
          onLongPress={() => handleDeleteBudget(item)}
        >
          <View style={styles.budgetHeader}>
            <View style={styles.categoryTitleRow}>
              <View style={styles.iconContainer}>
                <Ionicons name={icon} size={24} color="#f44336" />
              </View>
              <Text style={styles.categoryName}>{item.categoryName}</Text>
            </View>
            <View style={styles.budgetActions}>
              <TouchableOpacity
                onPress={() => handleEditBudget(item.budgetId)}
                style={styles.actionButton}
              >
                <Ionicons name="pencil" size={20} color={COLORS.primary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDeleteBudget(item)}
                style={styles.actionButton}
              >
                <Ionicons name="trash-outline" size={20} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.budgetAmounts}>
            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Spent:</Text>
              <Text
                style={[
                  styles.amountValue,
                  item.isOverBudget && styles.overBudgetText,
                ]}
              >
                {formatCurrency(item.spentAmount)}
              </Text>
            </View>
            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Limit:</Text>
              <Text style={styles.amountValue}>
                {formatCurrency(item.monthlyLimit)}
              </Text>
            </View>
            <View style={styles.amountRow}>
              <Text style={styles.amountLabel}>Remaining:</Text>
              <Text
                style={[
                  styles.amountValue,
                  item.isOverBudget && styles.overBudgetText,
                ]}
              >
                {formatCurrency(item.remainingAmount)}
              </Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${progressWidth}%`,
                    backgroundColor: progressColor,
                  },
                ]}
              />
            </View>
            <Text
              style={[
                styles.percentageText,
                { color: progressColor },
              ]}
            >
              {item.percentageUsed.toFixed(1)}%
            </Text>
          </View>

          {item.isOverBudget && (
            <View style={styles.overBudgetBadge}>
              <Ionicons name="warning" size={16} color={COLORS.error} />
              <Text style={styles.overBudgetBadgeText}>Over Budget</Text>
            </View>
          )}
        </TouchableOpacity>
      </Card>
    );
  };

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
        <ErrorMessage message={error} onRetry={loadBudgetUsages} />
      </Container>
    );
  }

  return (
    <Container>
      {budgetUsages.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No Budgets"
          message="Start managing your spending by creating budgets for your expense categories."
          actionText="Create Budget"
          onAction={handleAddBudget}
        />
      ) : (
        <FlatList
          data={budgetUsages}
          renderItem={renderBudgetItem}
          keyExtractor={(item) => item.budgetId.toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Action Button */}
      {budgetUsages.length > 0 && (
        <FloatingActionButton onPress={handleAddBudget} />
      )}
      {/* Budget Form Modal */}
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
            <BudgetForm
              {...(selectedBudgetId && { budgetId: selectedBudgetId })}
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
    backgroundColor: COLORS.surface,
  },
  title: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl + 60,
  },
  budgetCard: {
    marginBottom: SPACING.sm,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  categoryTitleRow: {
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
  categoryName: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  budgetActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    padding: SPACING.xs,
  },
  budgetAmounts: {
    marginBottom: SPACING.sm,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  amountLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  amountValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  overBudgetText: {
    color: COLORS.error,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  percentageText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    minWidth: 50,
    textAlign: 'right',
  },
  overBudgetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    backgroundColor: `${COLORS.error}20`,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 4,
    marginTop: SPACING.xs,
  },
  overBudgetBadgeText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.error,
    fontWeight: '600',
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
});

export default BudgetListScreen;
