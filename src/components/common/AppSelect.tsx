// Reusable select/picker component

import React, { useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    Modal,
    FlatList,
    StyleSheet,
    ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZES } from '@/constants';

export interface SelectOption {
    label: string;
    value: string | number;
}

interface AppSelectProps {
    label?: string;
    placeholder?: string;
    value?: string | number;
    options: SelectOption[];
    onSelect: (value: string | number) => void;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    containerStyle?: ViewStyle;
}

const AppSelect: React.FC<AppSelectProps> = ({
    label,
    placeholder = 'Select an option',
    value,
    options,
    onSelect,
    error,
    required = false,
    disabled = false,
    containerStyle,
}) => {
    const [isModalVisible, setIsModalVisible] = useState(false);

    const selectedOption = options.find((opt) => opt.value === value);
    const hasError = !!error;

    const handleSelect = (selectedValue: string | number) => {
        onSelect(selectedValue);
        setIsModalVisible(false);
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
                    styles.selectButton,
                    hasError && styles.selectButtonError,
                    disabled && styles.selectButtonDisabled,
                ]}
                onPress={() => !disabled && setIsModalVisible(true)}
                disabled={disabled}
                activeOpacity={0.7}
            >
                <Text
                    style={[
                        styles.selectText,
                        !selectedOption && styles.placeholderText,
                    ]}
                >
                    {selectedOption ? selectedOption.label : placeholder}
                </Text>
                <Ionicons
                    name="chevron-down"
                    size={20}
                    color={disabled ? COLORS.disabled : COLORS.textSecondary}
                />
            </TouchableOpacity>
            {hasError && <Text style={styles.errorText}>{error}</Text>}

            <Modal
                visible={isModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setIsModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setIsModalVisible(false)}
                    />
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{label || 'Select'}</Text>
                            <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                                <Ionicons name="close-circle" size={28} color={COLORS.textSecondary} />
                            </TouchableOpacity>
                        </View>
                        <FlatList
                            data={options}
                            keyExtractor={(item) => item.value.toString()}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[
                                        styles.optionItem,
                                        item.value === value && styles.optionItemSelected,
                                    ]}
                                    onPress={() => handleSelect(item.value)}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={[
                                            styles.optionText,
                                            item.value === value && styles.optionTextSelected,
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                    {item.value === value && (
                                        <View style={styles.checkmark}>
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={24}
                                                color={COLORS.primary}
                                            />
                                        </View>
                                    )}
                                </TouchableOpacity>
                            )}
                        />
                    </View>
                </View>
            </Modal>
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
    selectButton: {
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
    selectButtonError: {
        borderColor: COLORS.error,
        backgroundColor: '#FFF5F5',
    },
    selectButtonDisabled: {
        backgroundColor: '#F5F5F5',
        borderColor: '#D0D0D0',
        opacity: 0.6,
    },
    selectText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
        flex: 1,
        fontWeight: '500',
    },
    placeholderText: {
        color: COLORS.textSecondary,
        fontWeight: '400',
    },
    errorText: {
        fontSize: FONT_SIZES.xs,
        color: COLORS.error,
        marginTop: SPACING.xs,
        marginLeft: SPACING.xs,
        fontWeight: '500',
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '70%',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 8,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: SPACING.lg,
        borderBottomWidth: 2,
        borderBottomColor: '#F0F0F0',
    },
    modalTitle: {
        fontSize: FONT_SIZES.lg,
        fontWeight: '700',
        color: COLORS.text,
    },
    optionItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: SPACING.md + 2,
        paddingHorizontal: SPACING.lg,
        borderBottomWidth: 1,
        borderBottomColor: '#F5F5F5',
    },
    optionItemSelected: {
        backgroundColor: '#E3F2FD',
    },
    optionText: {
        fontSize: FONT_SIZES.md,
        color: COLORS.text,
        flex: 1,
    },
    optionTextSelected: {
        color: COLORS.primary,
        fontWeight: '600',
    },
    checkmark: {
        marginLeft: SPACING.sm,
    },
});

export default AppSelect;
