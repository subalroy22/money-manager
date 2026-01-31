import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';

interface MonthlyOverviewProps {
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
}

/**
 * MonthlyOverview component displays the financial summary for the current month
 * Requirements: 4.1, 4.2, 4.3
 */
const MonthlyOverview: React.FC<MonthlyOverviewProps> = ({
    totalIncome,
    totalExpenses,
    netBalance,
}) => {
    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const getCurrentMonthYear = (): string => {
        const now = new Date();
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        return `${monthNames[now.getMonth()]}, ${now.getFullYear()}`;
    };

    const isIncomeGreater = totalIncome >= totalExpenses;

    return (
        <View style={styles.container}>
            {/* Main Balance Card */}
            <View style={styles.balanceCard}>
                <LinearGradient
                    colors={isIncomeGreater
                        ? ['#56ab2f', '#a8e063']
                        : ['#ff6b6b', '#ee5a6f']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.gradient}
                >
                    {/* Decorative elements */}
                    <View style={styles.decorativePattern}>
                        <Ionicons name="cash-outline" size={150} color="rgba(255, 255, 255, 0.2)" style={styles.dollarSign1} />
                        <Ionicons name="wallet-outline" size={90} color="rgba(255, 255, 255, 0.18)" style={styles.dollarSign2} />
                        <Ionicons name="card-outline" size={60} color="rgba(255, 255, 255, 0.12)" style={styles.dollarSign3} />
                    </View>

                    <View style={styles.balanceContent}>
                        <View style={styles.balanceHeader}>
                            <View>
                                <Text style={styles.balanceLabel}>Total Balance</Text>
                                <Text style={styles.balanceSubtext}>{getCurrentMonthYear()}</Text>
                            </View>
                            <View style={styles.iconBadge}>
                                <Ionicons
                                    name={isIncomeGreater ? 'trending-up' : 'trending-down'}
                                    size={28}
                                    color="#FFFFFF"
                                />
                            </View>
                        </View>
                        <Text style={styles.balanceAmount}>{formatCurrency(netBalance)}</Text>
                    </View>
                </LinearGradient>
            </View>

            {/* Income and Expense Cards */}
            <View style={styles.row}>
                {/* Income Card */}
                <View style={[styles.statCard, styles.incomeCard]}>
                    <View style={styles.statHeader}>
                        <Ionicons name="arrow-down-circle" size={24} color="#4CAF50" />
                        <Text style={styles.statLabel}>Income</Text>
                    </View>
                    <Text style={styles.statAmount}>{formatCurrency(totalIncome)}</Text>
                </View>

                {/* Expense Card */}
                <View style={[styles.statCard, styles.expenseCard]}>
                    <View style={styles.statHeader}>
                        <Ionicons name="arrow-up-circle" size={24} color="#f44336" />
                        <Text style={styles.statLabel}>Expenses</Text>
                    </View>
                    <Text style={styles.statAmount}>{formatCurrency(totalExpenses)}</Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.sm,
    },
    balanceCard: {
        overflow: 'hidden',
        marginBottom: SPACING.md,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    gradient: {
        padding: SPACING.xl,
        paddingVertical: SPACING.xl + SPACING.md,
        position: 'relative',
        overflow: 'hidden',
    },
    decorativePattern: {
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
    },
    dollarSign1: {
        position: 'absolute',
        top: 20,
        left: 20,
        opacity: 0.2,
    },
    dollarSign2: {
        position: 'absolute',
        bottom: 10,
        right: 10,
        opacity: 0.4,
    },
    dollarSign3: {
        position: 'absolute',
        top: '75%',
        right: 60,
        opacity: 0.3,
    },
    balanceContent: {
        position: 'relative',
        zIndex: 1,
    },
    balanceHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: SPACING.md,
    },
    balanceLabel: {
        fontSize: FONT_SIZES.xl,
        color: 'rgba(255,255,255,0.95)',
        fontWeight: '700',
        marginBottom: 4,
    },
    balanceSubtext: {
        fontSize: FONT_SIZES.sm,
        color: 'rgba(255,255,255,0.8)',
        fontWeight: '600',
    },
    iconBadge: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 2,
    },
    balanceAmount: {
        fontSize: 48,
        fontWeight: 'bold',
        color: '#FFFFFF',
        letterSpacing: -1,
    },
    row: {
        flexDirection: 'row',
        gap: SPACING.md,
    },
    statCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        padding: SPACING.md,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    incomeCard: {
        borderLeftWidth: 4,
        borderLeftColor: '#4CAF50',
    },
    expenseCard: {
        borderLeftWidth: 4,
        borderLeftColor: '#f44336',
    },
    statHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.xs,
        marginBottom: SPACING.sm,
    },
    statLabel: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.textSecondary,
        fontWeight: '500',
    },
    statAmount: {
        fontSize: FONT_SIZES.xl,
        fontWeight: 'bold',
        color: COLORS.text,
    },
});

export default MonthlyOverview;
