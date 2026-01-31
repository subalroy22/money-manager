import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import { EmptyState } from '@/components/common';
import { Transaction } from '@/models';

interface RecentTransactionsListProps {
    transactions: Transaction[];
    onTransactionPress?: (transaction: Transaction) => void;
}

/**
 * RecentTransactionsList component displays the most recent transactions
 * Requirements: 4.4
 */
const RecentTransactionsList: React.FC<RecentTransactionsListProps> = ({
    transactions,
    onTransactionPress,
}) => {
    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const formatDate = (dateString: string): string => {
        try {
            const date = new Date(dateString);
            const today = new Date();
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);

            if (date.toDateString() === today.toDateString()) {
                return 'Today';
            } else if (date.toDateString() === yesterday.toDateString()) {
                return 'Yesterday';
            }
            return format(date, 'MMM dd');
        } catch {
            return dateString;
        }
    };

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

    const renderTransaction = ({ item }: { item: Transaction }) => {
        const isIncome = item.type === 'income';
        const icon = getCategoryIcon(item.categoryName, item.type);

        return (
            <TouchableOpacity
                style={styles.transactionItem}
                onPress={() => onTransactionPress?.(item)}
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
                            name={icon as any}
                            size={24}
                            color={isIncome ? '#4CAF50' : '#f44336'}
                        />
                    </View>
                    <View style={styles.transactionInfo}>
                        <Text style={styles.categoryName}>{item.categoryName}</Text>
                        <View style={styles.metaRow}>
                            <Text style={styles.transactionDate}>{formatDate(item.date)}</Text>
                            {item.note && (
                                <>
                                    <Text style={styles.dot}>•</Text>
                                    <Text style={styles.transactionNote} numberOfLines={1}>
                                        {item.note}
                                    </Text>
                                </>
                            )}
                        </View>
                    </View>
                </View>
                <Text
                    style={[
                        styles.transactionAmount,
                        { color: isIncome ? '#4CAF50' : '#f44336' },
                    ]}
                >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(item.amount)}
                </Text>
            </TouchableOpacity>
        );
    };

    if (transactions.length === 0) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <Text style={styles.title}>Recent Transactions</Text>
                </View>
                <EmptyState
                    icon="receipt-outline"
                    message="No transactions yet"
                    description="Start by adding your first transaction"
                />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Recent Transactions</Text>
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>{transactions.length}</Text>
                </View>
            </View>
            <FlatList
                data={transactions}
                renderItem={renderTransaction}
                keyExtractor={(item) => item.id.toString()}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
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
    },
    header: {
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
    badge: {
        backgroundColor: '#E3F2FD',
        paddingHorizontal: SPACING.sm,
        paddingVertical: 4,
        borderRadius: 12,
        minWidth: 32,
        alignItems: 'center',
    },
    badgeText: {
        fontSize: FONT_SIZES.sm,
        fontWeight: '600',
        color: '#1976D2',
    },
    transactionItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: SPACING.sm,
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
    transactionNote: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textSecondary,
        fontStyle: 'italic',
        flex: 1,
    },
    transactionAmount: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        marginLeft: SPACING.sm,
    },
    separator: {
        height: 1,
        backgroundColor: '#E0E0E0',
        marginVertical: SPACING.xs,
    },
});

export default RecentTransactionsList;
