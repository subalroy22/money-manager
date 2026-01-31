// Empty state component

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';
import AppButton from './AppButton';

interface EmptyStateProps {
    icon?: keyof typeof Ionicons.glyphMap;
    title: string;
    message?: string;
    actionText?: string;
    onAction?: () => void;
    containerStyle?: ViewStyle;
}

const EmptyState: React.FC<EmptyStateProps> = ({
    icon = 'file-tray-outline',
    title,
    message,
    actionText,
    onAction,
    containerStyle,
}) => {
    return (
        <View style={[styles.container, containerStyle]}>
            <Ionicons name={icon} size={64} color={COLORS.textSecondary} style={styles.icon} />
            <Text style={styles.title}>{title}</Text>
            {message && <Text style={styles.message}>{message}</Text>}
            {actionText && onAction && (
                <AppButton
                    title={actionText}
                    onPress={onAction}
                    variant="primary"
                    size="medium"
                    style={styles.button}
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SPACING.xl,
    },
    icon: {
        marginBottom: SPACING.lg,
        opacity: 0.5,
    },
    title: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '600',
        color: COLORS.text,
        textAlign: 'center',
        marginBottom: SPACING.sm,
    },
    message: {
        fontSize: FONT_SIZES.md,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: SPACING.lg,
    },
    button: {
        marginTop: SPACING.md,
    },
});

export default EmptyState;
