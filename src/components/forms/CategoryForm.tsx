// Category form component for add/edit
// Requirements: 3.2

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
    CreateCategoryRequest,
    UpdateCategoryRequest,
    TransactionType,
} from '@/models';
import { categoryService } from '@/services/category';

interface CategoryFormProps {
    categoryId?: number;
    initialType?: TransactionType;
    onSuccess: () => void;
    onCancel: () => void;
}

interface FormData {
    name: string;
    type: TransactionType;
}

interface FormErrors {
    name?: string;
    type?: string;
}

const CategoryForm: React.FC<CategoryFormProps> = ({
    categoryId,
    initialType,
    onSuccess,
    onCancel,
}) => {
    const [initialLoading, setInitialLoading] = useState(!!categoryId);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const [formData, setFormData] = useState<FormData>({
        name: '',
        type: initialType || 'expense',
    });

    const [errors, setErrors] = useState<FormErrors>({});

    // Load category data if editing
    useEffect(() => {
        const loadData = async () => {
            if (!categoryId) {
                setInitialLoading(false);
                return;
            }

            try {
                setError(null);
                setInitialLoading(true);

                const category = await categoryService.getCategoryById(categoryId);

                if (category) {
                    setFormData({
                        name: category.name,
                        type: category.type,
                    });
                } else {
                    setError('Category not found');
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load category');
            } finally {
                setInitialLoading(false);
            }
        };

        loadData();
    }, [categoryId]);

    // Validate form
    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};

        // Validate name
        if (!formData.name || formData.name.trim().length === 0) {
            newErrors.name = 'Category name is required';
        } else if (formData.name.trim().length > 100) {
            newErrors.name = 'Category name cannot exceed 100 characters';
        }

        // Validate type
        if (!formData.type || !['income', 'expense'].includes(formData.type)) {
            newErrors.type = 'Category type must be either Income or Expense';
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

            if (categoryId) {
                // Update existing category
                const updateRequest: UpdateCategoryRequest = {
                    name: formData.name.trim(),
                };

                await categoryService.updateCategory(categoryId, updateRequest);
            } else {
                // Create new category
                const createRequest: CreateCategoryRequest = {
                    name: formData.name.trim(),
                    type: formData.type,
                };

                await categoryService.createCategory(createRequest);
            }

            onSuccess();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : `Failed to ${categoryId ? 'update' : 'create'} category`
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleNameChange = (text: string) => {
        setFormData({ ...formData, name: text });
        if (errors.name) {
            const { name, ...rest } = errors;
            setErrors(rest);
        }
    };

    const handleTypeChange = (value: string | number) => {
        setFormData({ ...formData, type: value as TransactionType });
        if (errors.type) {
            const { type, ...rest } = errors;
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
                    {categoryId ? 'Edit Category' : 'Add Category'}
                </Text>

                {/* Category Name */}
                <AppInput
                    label="Category Name"
                    placeholder="Enter category name"
                    value={formData.name}
                    onChangeText={handleNameChange}
                    {...(errors.name && { error: errors.name })}
                    required
                    autoFocus={!categoryId}
                />

                {/* Category Type - Only editable when creating */}
                <AppSelect
                    label="Category Type"
                    placeholder="Select type"
                    value={formData.type}
                    options={[
                        { label: 'Income', value: 'income' },
                        { label: 'Expense', value: 'expense' },
                    ]}
                    onSelect={handleTypeChange}
                    {...(errors.type && { error: errors.type })}
                    required
                    disabled={!!categoryId}
                />

                {categoryId && (
                    <Text style={styles.helperText}>
                        Note: Category type cannot be changed after creation
                    </Text>
                )}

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
                        title={categoryId ? 'Update' : 'Create'}
                        onPress={handleSubmit}
                        variant="primary"
                        style={styles.actionButton}
                        loading={submitting}
                        disabled={submitting}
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

export default CategoryForm;
