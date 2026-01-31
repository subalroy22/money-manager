// Transaction form component for add/edit
// Requirements: 2.1, 2.2, 2.3, 2.4, 2.7

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { format } from 'date-fns';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import {
    AppInput,
    AppSelect,
    AppDatePicker,
    AppButton,
    LoadingSpinner,
    ErrorMessage,
} from '@/components/common';
import {
    CreateTransactionRequest,
    UpdateTransactionRequest,
    Category,
    TransactionType,
} from '@/models';
import { transactionService } from '@/services/transaction';
import { categoryService } from '@/services/category';

interface TransactionFormProps {
    transactionId?: number;
    onSuccess: () => void;
    onCancel: () => void;
}

interface FormData {
    type: TransactionType;
    amount: string;
    categoryId: number | undefined;
    date: Date;
    note: string;
}

interface FormErrors {
    type?: string;
    amount?: string;
    categoryId?: string;
    date?: string;
    note?: string;
}

const TransactionForm: React.FC<TransactionFormProps> = ({
    transactionId,
    onSuccess,
    onCancel,
}) => {
    const [initialLoading, setInitialLoading] = useState(!!transactionId);
    const [error, setError] = useState<string | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const [formData, setFormData] = useState<FormData>({
        type: 'expense',
        amount: '',
        categoryId: undefined,
        date: new Date(),
        note: '',
    });

    const [errors, setErrors] = useState<FormErrors>({});

    // Load categories and transaction data if editing
    useEffect(() => {
        const loadData = async () => {
            try {
                setError(null);

                // Load categories
                const categoriesData = await categoryService.getCategories();
                setCategories(categoriesData);

                // Load transaction if editing
                if (transactionId) {
                    setInitialLoading(true);
                    const transaction = await transactionService.getTransactionById(
                        transactionId
                    );

                    if (transaction) {
                        setFormData({
                            type: transaction.type,
                            amount: transaction.amount.toString(),
                            categoryId: transaction.categoryId,
                            date: new Date(transaction.date),
                            note: transaction.note || '',
                        });
                    } else {
                        setError('Transaction not found');
                    }
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to load data');
            } finally {
                setInitialLoading(false);
            }
        };

        loadData();
    }, [transactionId]);

    // Filter categories based on transaction type
    const filteredCategories = categories.filter(
        (cat) => cat.type === formData.type
    );

    // Validate form
    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};

        // Validate type
        if (!formData.type) {
            newErrors.type = 'Transaction type is required';
        }

        // Validate amount
        if (!formData.amount) {
            newErrors.amount = 'Amount is required';
        } else {
            const amountNum = parseFloat(formData.amount);
            if (isNaN(amountNum)) {
                newErrors.amount = 'Amount must be a valid number';
            } else if (amountNum <= 0) {
                newErrors.amount = 'Amount must be greater than zero';
            }
        }

        // Validate category
        if (!formData.categoryId) {
            newErrors.categoryId = 'Category is required';
        }

        // Validate date
        if (!formData.date) {
            newErrors.date = 'Date is required';
        } else if (isNaN(formData.date.getTime())) {
            newErrors.date = 'Invalid date';
        }

        // Validate note (optional but has max length)
        if (formData.note && formData.note.length > 500) {
            newErrors.note = 'Note cannot exceed 500 characters';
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

            const amountNum = parseFloat(formData.amount);
            const dateStr = format(formData.date, 'yyyy-MM-dd');

            if (transactionId) {
                // Update existing transaction
                const updateRequest: UpdateTransactionRequest = {
                    type: formData.type,
                    amount: amountNum,
                    categoryId: formData.categoryId!,
                    date: dateStr,
                    ...(formData.note && { note: formData.note }),
                };

                await transactionService.updateTransaction(transactionId, updateRequest);
            } else {
                // Create new transaction
                const createRequest: CreateTransactionRequest = {
                    type: formData.type,
                    amount: amountNum,
                    categoryId: formData.categoryId!,
                    date: dateStr,
                    ...(formData.note && { note: formData.note }),
                };

                await transactionService.createTransaction(createRequest);
            }

            onSuccess();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : `Failed to ${transactionId ? 'update' : 'create'} transaction`
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleTypeChange = (value: string | number) => {
        const newType = value as TransactionType;
        setFormData({
            ...formData,
            type: newType,
            categoryId: undefined, // Reset category when type changes
        });
        const newErrors = { ...errors };
        delete newErrors.type;
        delete newErrors.categoryId;
        setErrors(newErrors);
    };

    const handleAmountChange = (text: string) => {
        // Allow only numbers and decimal point
        const sanitized = text.replace(/[^0-9.]/g, '');
        setFormData({ ...formData, amount: sanitized });
        const newErrors = { ...errors };
        delete newErrors.amount;
        setErrors(newErrors);
    };

    const handleCategoryChange = (value: string | number) => {
        setFormData({ ...formData, categoryId: value as number });
        const newErrors = { ...errors };
        delete newErrors.categoryId;
        setErrors(newErrors);
    };

    const handleDateChange = (date: Date) => {
        setFormData({ ...formData, date });
        const newErrors = { ...errors };
        delete newErrors.date;
        setErrors(newErrors);
    };

    const handleNoteChange = (text: string) => {
        setFormData({ ...formData, note: text });
        const newErrors = { ...errors };
        delete newErrors.note;
        setErrors(newErrors);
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
                    {transactionId ? 'Edit Transaction' : 'Add Transaction'}
                </Text>

                {/* Transaction Type */}
                <AppSelect
                    label="Transaction Type"
                    placeholder="Select type"
                    value={formData.type}
                    options={[
                        { label: 'Income', value: 'income' },
                        { label: 'Expense', value: 'expense' },
                    ]}
                    onSelect={handleTypeChange}
                    error={errors.type}
                    required
                />

                {/* Amount */}
                <AppInput
                    label="Amount"
                    placeholder="0.00"
                    value={formData.amount}
                    onChangeText={handleAmountChange}
                    keyboardType="decimal-pad"
                    error={errors.amount}
                    required
                />

                {/* Category */}
                <AppSelect
                    label="Category"
                    placeholder="Select category"
                    value={formData.categoryId}
                    options={filteredCategories.map((cat) => ({
                        label: cat.name,
                        value: cat.id,
                    }))}
                    onSelect={handleCategoryChange}
                    error={errors.categoryId}
                    required
                />

                {/* Date */}
                <AppDatePicker
                    label="Date"
                    value={formData.date}
                    onChange={handleDateChange}
                    error={errors.date}
                    required
                />

                {/* Note */}
                <AppInput
                    label="Note"
                    placeholder="Add a note (optional)"
                    value={formData.note}
                    onChangeText={handleNoteChange}
                    multiline
                    numberOfLines={3}
                    error={errors.note}
                    style={styles.noteInput}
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
                        title={transactionId ? 'Update' : 'Create'}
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
    noteInput: {
        minHeight: 80,
        textAlignVertical: 'top',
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
export default TransactionForm;
