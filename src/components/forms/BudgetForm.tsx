// Budget form component for add/edit
// Requirements: 6.1, 6.4, 6.5

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import {
    AppInput,
    AppSelect,
    AppButton,
    LoadingSpinner,
    ErrorMessage,
} from '@/components/common';
import {
    CreateBudgetRequest,
    UpdateBudgetRequest,
    Category,
} from '@/models';
import { budgetService } from '@/services/budget';
import { categoryService } from '@/services/category';

interface BudgetFormProps {
    budgetId?: number;
    onSuccess: () => void;
    onCancel: () => void;
}

interface FormData {
    categoryId: number | undefined;
    monthlyLimit: string;
}

interface FormErrors {
    categoryId?: string;
    monthlyLimit?: string;
}

const BudgetForm: React.FC<BudgetFormProps> = ({
    budgetId,
    onSuccess,
    onCancel,
}) => {
    const [initialLoading, setInitialLoading] = useState(!!budgetId);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [availableCategories, setAvailableCategories] = useState<Category[]>([]);

    const [formData, setFormData] = useState<FormData>({
        categoryId: undefined,
        monthlyLimit: '',
    });

    const [errors, setErrors] = useState<FormErrors>({});

    // Load categories and budget data if editing
    useEffect(() => {
        const loadData = async () => {
            try {
                setError(null);

                // Load expense categories
                const expenseCategories = await categoryService.getCategories('expense');

                if (budgetId) {
                    setInitialLoading(true);

                    // Load budget data
                    const budget = await budgetService.getBudgetById(budgetId);

                    if (budget) {
                        setFormData({
                            categoryId: budget.categoryId,
                            monthlyLimit: budget.monthlyLimit.toString(),
                        });

                        // When editing, only show the current category
                        setAvailableCategories(
                            expenseCategories.filter((cat) => cat.id === budget.categoryId)
                        );
                    } else {
                        setError('Budget not found');
                    }
                } else {
                    // When creating, filter out categories that already have budgets
                    const budgets = await budgetService.getBudgets();
                    const categoriesWithBudgets = new Set(
                        budgets.map((b) => b.categoryId)
                    );

                    const available = expenseCategories.filter(
                        (cat) => !categoriesWithBudgets.has(cat.id)
                    );
                    setAvailableCategories(available);
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load data');
            } finally {
                setInitialLoading(false);
            }
        };

        loadData();
    }, [budgetId]);

    // Validate form
    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};

        // Validate category
        if (!formData.categoryId) {
            newErrors.categoryId = 'Category is required';
        }

        // Validate monthly limit
        if (!formData.monthlyLimit) {
            newErrors.monthlyLimit = 'Monthly limit is required';
        } else {
            const limitNum = parseFloat(formData.monthlyLimit);
            if (isNaN(limitNum)) {
                newErrors.monthlyLimit = 'Monthly limit must be a valid number';
            } else if (limitNum <= 0) {
                newErrors.monthlyLimit = 'Monthly limit must be greater than zero';
            } else if (limitNum > 999999999.99) {
                newErrors.monthlyLimit = 'Monthly limit is too large';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) {
            return;
        }

        try {
            setSubmitting(true);
            setError(null);

            const limitNum = parseFloat(formData.monthlyLimit);

            if (budgetId) {
                // Update existing budget
                const updateRequest: UpdateBudgetRequest = {
                    monthlyLimit: limitNum,
                };

                await budgetService.updateBudget(budgetId, updateRequest);
            } else {
                // Create new budget
                const createRequest: CreateBudgetRequest = {
                    categoryId: formData.categoryId!,
                    monthlyLimit: limitNum,
                };

                await budgetService.createBudget(createRequest);
            }

            onSuccess();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : `Failed to ${budgetId ? 'update' : 'create'} budget`
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleCategoryChange = (value: string | number) => {
        setFormData({ ...formData, categoryId: value as number });
        if (errors.categoryId) {
            const { categoryId, ...rest } = errors;
            setErrors(rest);
        }
    };

    const handleMonthlyLimitChange = (text: string) => {
        // Allow only numbers and decimal point
        const sanitized = text.replace(/[^0-9.]/g, '');
        setFormData({ ...formData, monthlyLimit: sanitized });
        if (errors.monthlyLimit) {
            const { monthlyLimit, ...rest } = errors;
            setErrors(rest);
        }
    };

    if (initialLoading) {
        return (
            <View style={styles.loadingContainer}>
                <LoadingSpinner />
            </View>
        );
    }

    if (error && !submitting) {
        return (
            <View style={styles.errorContainer}>
                <ErrorMessage message={error} onRetry={onCancel} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <Text style={styles.title}>
                    {budgetId ? 'Edit Budget' : 'Create Budget'}
                </Text>

                {availableCategories.length === 0 && !budgetId && (
                    <View style={styles.noCategories}>
                        <Text style={styles.noCategoriesText}>
                            All expense categories already have budgets. Delete an existing
                            budget or create a new expense category first.
                        </Text>
                    </View>
                )}

                {/* Category */}
                <AppSelect
                    label="Category"
                    placeholder="Select category"
                    value={formData.categoryId}
                    options={availableCategories.map((cat) => ({
                        label: cat.name,
                        value: cat.id,
                    }))}
                    onSelect={handleCategoryChange}
                    {...(errors.categoryId && { error: errors.categoryId })}
                    required
                    disabled={!!budgetId}
                />

                {budgetId && (
                    <Text style={styles.helperText}>
                        Note: Category cannot be changed after creation
                    </Text>
                )}

                {/* Monthly Limit */}
                <AppInput
                    label="Monthly Limit"
                    placeholder="0.00"
                    value={formData.monthlyLimit}
                    onChangeText={handleMonthlyLimitChange}
                    keyboardType="decimal-pad"
                    {...(errors.monthlyLimit && { error: errors.monthlyLimit })}
                    required
                />

                {error && submitting && (
                    <Text style={styles.submitError}>{error}</Text>
                )}

                {/* Action Buttons */}
                <View style={styles.actions}>
                    <AppButton
                        title="Cancel"
                        onPress={onCancel}
                        variant="outline"
                        style={styles.actionButton}
                        disabled={submitting}
                    />
                    <AppButton
                        title={budgetId ? 'Update' : 'Create'}
                        onPress={handleSubmit}
                        variant="primary"
                        style={styles.actionButton}
                        loading={submitting}
                        disabled={submitting || (availableCategories.length === 0 && !budgetId)}
                    />
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        maxHeight: '100%',
    },
    loadingContainer: {
        padding: SPACING.xl,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F5F7FA',
    },
    errorContainer: {
        padding: SPACING.lg,
        backgroundColor: '#F5F7FA',
    },
    scrollView: {
        maxHeight: '100%',
    },
    scrollContent: {
        padding: SPACING.lg,
    },
    title: {
        fontSize: FONT_SIZES.xxl,
        fontWeight: 'bold',
        marginBottom: SPACING.md,
        color: COLORS.text,
    },
    helperText: {
        fontSize: FONT_SIZES.sm,
        marginTop: -SPACING.sm,
        marginBottom: SPACING.md,
        fontStyle: 'italic',
        color: COLORS.textSecondary,
        paddingHorizontal: SPACING.xs,
    },
    noCategories: {
        padding: SPACING.lg,
        backgroundColor: '#FFF3E0',
        borderRadius: 12,
        marginBottom: SPACING.lg,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.warning,
    },
    noCategoriesText: {
        fontSize: FONT_SIZES.sm,
        textAlign: 'center',
        color: '#E65100',
        lineHeight: 20,
    },
    submitError: {
        fontSize: FONT_SIZES.sm,
        textAlign: 'center',
        marginTop: SPACING.md,
        marginBottom: SPACING.sm,
        color: COLORS.error,
        fontWeight: '600',
    },
    actions: {
        flexDirection: 'row',
        gap: SPACING.md,
        marginTop: SPACING.xl,
        paddingTop: SPACING.md,
    },
    actionButton: {
        flex: 1,
    },
});

export default BudgetForm;
