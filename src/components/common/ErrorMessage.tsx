// Error message component

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';

interface ErrorMessageProps {
    message: string;
    onRetry?: () => void;
    retryText?: string;
    containerStyle?: ViewStyle;
    showIcon?: boolean;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({
    message,
    onRetry,
    retryText = 'Try Again',
    containerStyle,
    showIcon = true,
}) => {
    return (
        <View style={[styles.container, containerStyle]}>
            {showIcon && (
                <Ionicons
                    name="alert-circle-outline"
                    size={32}
                    color={COLORS.error}
                    style={styles.icon}
                />
            )}
            <Text style={styles.message}>{message}</Text>
            {onRetry && (
                <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
                    <Text style={styles.retryText}>{retryText}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        backgroundColor: `${COLORS.error}10`,
        borderLeftWidth: 4,
        borderLeftColor: COLORS.error,
        borderRadius: 8,
        padding: SPACING.md,
        marginVertical: SPACING.sm,
    },
    icon: {
        marginBottom: SPACING.sm,
    },
    message: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.error,
        lineHeight: 20,
    },
    retryButton: {
        marginTop: SPACING.md,
        alignSelf: 'flex-start',
    },
    retryText: {
        fontSize: FONT_SIZES.sm,
        color: COLORS.primary,
        fontWeight: '600',
    },
});

export default ErrorMessage;
