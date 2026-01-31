// Reusable text input component

import React, { useState } from 'react';
import {
    View,
    TextInput,
    Text,
    StyleSheet,
    TextInputProps,
    ViewStyle,
} from 'react-native';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';

interface AppInputProps extends TextInputProps {
    label?: string;
    error?: string;
    helperText?: string;
    containerStyle?: ViewStyle;
    required?: boolean;
}

const AppInput: React.FC<AppInputProps> = ({
    label,
    error,
    helperText,
    containerStyle,
    required = false,
    style,
    ...textInputProps
}) => {
    const [isFocused, setIsFocused] = useState(false);

    const hasError = !!error;

    return (
        <View style={[styles.container, containerStyle]}>
            {label && (
                <Text style={styles.label}>
                    {label}
                    {required && <Text style={styles.required}> *</Text>}
                </Text>
            )}
            <View style={[
                styles.inputContainer,
                isFocused && styles.inputContainerFocused,
                hasError && styles.inputContainerError,
            ]}>
                <TextInput
                    style={[styles.input, style]}
                    placeholderTextColor={COLORS.textSecondary}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    {...textInputProps}
                />
            </View>
            {hasError && <Text style={styles.errorText}>{error}</Text>}
            {!hasError && helperText && (
                <Text style={styles.helperText}>{helperText}</Text>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.lg,
    },
    label: {
        fontSize: FONT_SIZES.sm,
        fontWeight: '600',
        color: COLORS.text,
        marginBottom: SPACING.sm,
    },
    required: {
        color: COLORS.error,
    },
    inputContainer: {
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#E0E0E0',
        borderRadius: 12,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    inputContainerFocused: {
        borderColor: COLORS.primary,
        backgroundColor: '#FFFFFF',
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 3,
    },
    inputContainerError: {
        borderColor: COLORS.error,
        backgroundColor: '#FFF5F5',
    },
    input: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm + 2,
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
        minHeight: 44,
    },
    errorText: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.error,
        marginTop: SPACING.xs,
        marginLeft: SPACING.xs,
        fontWeight: '500',
    },
    helperText: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.textSecondary,
        marginTop: SPACING.xs,
        marginLeft: SPACING.xs,
    },
});

export default AppInput;
