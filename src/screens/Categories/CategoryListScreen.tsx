// Category management screen
// Requirements: 3.2, 3.3, 3.4, 3.5

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SectionList,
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
  FloatingActionButton,
} from '@/components/common';
import { CategoryForm } from '@/components/forms';
import { Category, TransactionType } from '@/models';
import { categoryService } from '@/services/category';

interface CategoryWithUsage extends Category {
  transactionCount: number;
}

interface CategorySection {
  title: string;
  type: TransactionType;
  data: CategoryWithUsage[];
}

const CategoryListScreen: React.FC = () => {
  const [categories, setCategories] = useState<CategoryWithUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [typeModalVisible, setTypeModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    CategoryWithUsage | undefined
  >(undefined);
  const [formInitialType, setFormInitialType] = useState<TransactionType>('expense');

  // Load categories with usage data
  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const categoriesData = await categoryService.getCategoriesWithUsage();
      setCategories(categoriesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Organize categories into sections
  const sections: CategorySection[] = [
    {
      title: 'Income Categories',
      type: 'income',
      data: categories.filter((cat) => cat.type === 'income'),
    },
    {
      title: 'Expense Categories',
      type: 'expense',
      data: categories.filter((cat) => cat.type === 'expense'),
    },
  ];

  const handleAddCategory = (type: TransactionType) => {
    setSelectedCategory(undefined);
    setFormInitialType(type);
    setTypeModalVisible(false);
    setFormModalVisible(true);
  };

  const handleFabPress = () => {
    setTypeModalVisible(true);
  };

  const handleEditCategory = (category: CategoryWithUsage) => {
    setSelectedCategory(category);
    setFormInitialType(category.type);
    setFormModalVisible(true);
  };

  const handleDeleteCategory = (category: CategoryWithUsage) => {
    if (category.transactionCount > 0) {
      Alert.alert(
        'Cannot Delete Category',
        `This category has ${category.transactionCount} transaction${category.transactionCount > 1 ? 's' : ''
        } associated with it. Please reassign or delete those transactions first.`,
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${category.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await categoryService.deleteCategory(category.id);
              loadCategories();
            } catch (err) {
              Alert.alert(
                'Error',
                err instanceof Error ? err.message : 'Failed to delete category'
              );
            }
          },
        },
      ]
    );
  };

  const handleFormSuccess = () => {
    setFormModalVisible(false);
    setSelectedCategory(undefined);
    setFormInitialType('expense');
    loadCategories();
  };

  const handleFormCancel = () => {
    setFormModalVisible(false);
    setSelectedCategory(undefined);
    setFormInitialType('expense');
  };

  const getCategoryIcon = (name: string, type: TransactionType): string => {
    const lowerName = name.toLowerCase();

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

  const renderCategoryItem = ({ item }: { item: CategoryWithUsage }) => {
    const isIncome = item.type === 'income';
    const icon = getCategoryIcon(item.name, item.type);

    return (
      <TouchableOpacity
        style={styles.categoryItem}
        onPress={() => handleEditCategory(item)}
        onLongPress={() => handleDeleteCategory(item)}
        activeOpacity={0.7}
      >
        <View style={styles.categoryLeft}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: isIncome ? '#E8F5E9' : '#FFEBEE' },
            ]}
          >
            <Ionicons
              name={icon as any}
              size={24}
              color={isIncome ? '#4CAF50' : '#f44336'}
            />
          </View>
          <View style={styles.categoryInfo}>
            <Text style={styles.categoryName}>{item.name}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.usageText}>
                {item.transactionCount} transaction{item.transactionCount !== 1 ? 's' : ''}
              </Text>
              {item.isDefault && (
                <>
                  <Text style={styles.dot}>•</Text>
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultBadgeText}>Default</Text>
                  </View>
                </>
              )}
            </View>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
      </TouchableOpacity>
    );
  };

  const renderSectionHeader = ({ section }: { section: CategorySection }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
    </View>
  );

  const renderSectionEmpty = (section: CategorySection) => {
    if (section.data.length === 0) {
      return (
        <View style={styles.sectionEmpty}>
          <Text style={styles.sectionEmptyText}>
            No {section.type} categories yet
          </Text>
        </View>
      );
    }
    return null;
  };

  const renderItemSeparator = () => <View style={styles.separator} />;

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
        <ErrorMessage message={error} onRetry={loadCategories} />
      </Container>
    );
  }

  return (
    <Container>
      {categories.length === 0 ? (
        <EmptyState
          icon="pricetags-outline"
          title="No Categories"
          message="Start organizing your transactions by adding categories."
        />
      ) : (
        <View style={styles.listContainer}>
          <SectionList
            sections={sections}
            renderItem={renderCategoryItem}
            renderSectionHeader={renderSectionHeader}
            renderSectionFooter={({ section }) => renderSectionEmpty(section)}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={renderItemSeparator}
          />
        </View>
      )}

      {/* Floating Action Button */}
      {categories.length > 0 && (
        <FloatingActionButton onPress={handleFabPress} />
      )}

      {/* Type Selection Modal */}
      <Modal
        visible={typeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTypeModalVisible(false)}
      >
        <View style={styles.typeModalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setTypeModalVisible(false)}
          />
          <View style={styles.typeModalContent}>
            <Text style={styles.typeModalTitle}>Select Category Type</Text>
            <TouchableOpacity
              style={styles.typeOption}
              onPress={() => handleAddCategory('income')}
              activeOpacity={0.7}
            >
              <View style={[styles.typeIconContainer, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="trending-up" size={28} color="#4CAF50" />
              </View>
              <View style={styles.typeInfo}>
                <Text style={styles.typeTitle}>Income Category</Text>
                <Text style={styles.typeDescription}>For money you receive</Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
            <View style={styles.typeSeparator} />
            <TouchableOpacity
              style={styles.typeOption}
              onPress={() => handleAddCategory('expense')}
              activeOpacity={0.7}
            >
              <View style={[styles.typeIconContainer, { backgroundColor: '#FFEBEE' }]}>
                <Ionicons name="trending-down" size={28} color="#f44336" />
              </View>
              <View style={styles.typeInfo}>
                <Text style={styles.typeTitle}>Expense Category</Text>
                <Text style={styles.typeDescription}>For money you spend</Text>
              </View>
              <Ionicons name="chevron-forward" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Category Form Modal */}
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
            <CategoryForm
              {...(selectedCategory && { categoryId: selectedCategory.id })}
              initialType={formInitialType}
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
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingBottom: SPACING.xl + 60,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: '#F5F7FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.text,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  typeModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  typeModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '85%',
    maxWidth: 400,
    padding: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  typeModalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  typeIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  typeInfo: {
    flex: 1,
  },
  typeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 4,
  },
  typeDescription: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  typeSeparator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: SPACING.sm,
  },
  addButton: {
    padding: SPACING.xs,
  },
  sectionEmpty: {
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  sectionEmptyText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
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
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  categoryInfo: {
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
  usageText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  dot: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginHorizontal: 6,
  },
  defaultBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: 4,
  },
  defaultBadgeText: {
    fontSize: FONT_SIZES.xs,
    color: '#1976D2',
    fontWeight: '600',
  },
  separator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginLeft: SPACING.md + 48 + SPACING.sm,
  },
});

export default CategoryListScreen;
