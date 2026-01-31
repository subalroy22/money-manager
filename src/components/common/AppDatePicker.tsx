// Reusable date picker component

import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Platform,
    StyleSheet,
    ViewStyle,
} from 'react-native';
import DateTimePicker, {
    DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { COLORS, SPACING, FONT_SIZES, DATE_FORMATS } from '@/constants';

interface AppDatePickerProps {
    label?: string;
    value: Date;
    onChange: (date: Date) => void;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    minimumDate?: Date;
    maximumDate?: Date;
    containerStyle?: ViewStyle;
    mode?: 'date' | 'time' | 'datetime';
}

const AppDatePicker: React.FC<AppDatePickerProps> = ({
    label,
    value,
    onChange,
    error,
    required = false,
    disabled = false,
    minimumDate,
    maximumDate,
    containerStyle,
    mode = 'date',
}) => {
    const [show, setShow] = useState(false);

    const hasError = !!error;

    const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
        if (Platform.OS === 'android') {
            setShow(false);
        }

        if (event.type === 'set' && selectedDate) {
            onChange(selectedDate);
        }
    };

    const formatDate = (date: Date): string => {
        try {
            return format(date, DATE_FORMATS.display);
        } catch {
            return 'Invalid date';
        }
    };

    return (
        <View style={[styles.container, containerStyle]}>
            {label && (
                <Text style={styles.label}>
                    {label}
                    {required && <Text style={styles.required}> *</Text>}
                </Text>
            )}
            <TouchableOpacity
                style={[
                    styles.dateButton,
                    hasError && styles.dateButtonError,
                    disabled && styles.dateButtonDisabled,
                ]}
                onPress={() => !disabled && setShow(true)}
                disabled={disabled}
                activeOpacity={0.7}
            >
                <Text style={styles.dateText}>{formatDate(value)}</Text>
                <Ionicons
                    name="calendar"
                    size={20}
                    color={disabled ? COLORS.disabled : COLORS.primary}
                />
            </TouchableOpacity>
            {hasError && <Text style={styles.errorText}>{error}</Text>}

            {show && (
                <DateTimePicker
                    value={value}
                    mode={mode}
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={handleChange}
                    {...(minimumDate && { minimumDate })}
                    {...(maximumDate && { maximumDate })}
                />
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
    dateButton: {
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#E0E0E0',
        borderRadius: 12,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm + 2,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: 44,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    dateButtonError: {
        borderColor: COLORS.error,
        backgroundColor: '#FFF5F5',
    },
    dateButtonDisabled: {
        backgroundColor: '#F5F5F5',
        borderColor: '#D0D0D0',
        opacity: 0.6,
    },
    dateText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
        fontWeight: '500',
    },
    errorText: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.error,
        marginTop: SPACING.xs,
        marginLeft: SPACING.xs,
        fontWeight: '500',
    },
});

export default AppDatePicker;
