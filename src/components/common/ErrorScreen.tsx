// Error screen component

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';

interface ErrorScreenProps {
    title?: string;
    message: string;
    onRetry?: () => void;
    retryText?: string;
}

const ErrorScreen: React.FC<ErrorScreenProps> = ({
    title = 'Something went wrong',
    message,
    onRetry,
    retryText = 'Try Again',
}) => {
    return (
        <View style={styles.container}>
            <Ionicons
                name="alert-circle-outline"
                size={64}
                color={COLORS.error}
                style={styles.icon}
            />
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            {onRetry && (
                <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
                    <Text style={styles.retryButtonText}>{retryText}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SPACING.lg,
    },
    icon: {
        marginBottom: SPACING.lg,
    },
    title: {
        fontSize: FONT_SIZES.xl,
        fontWeight: 'bold',
        color: COLORS.error,
        marginBottom: SPACING.md,
        textAlign: 'center',
    },
    message: {
        fontSize: FONT_SIZES.md,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginBottom: SPACING.xl,
        lineHeight: 24,
    },
    retryButton: {
        backgroundColor: COLORS.primary,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md,
        borderRadius: 8,
    },
    retryButtonText: {
        color: COLORS.surface,
        fontSize: FONT_SIZES.md,
        fontWeight: '600',
    },
});

export default ErrorScreen;