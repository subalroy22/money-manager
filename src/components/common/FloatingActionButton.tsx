// Reusable Floating Action Button component

import React from 'react';
import {
    TouchableOpacity,
    StyleSheet,
    ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING } from '@/constants';

interface FloatingActionButtonProps {
    onPress: () => void;
    icon?: keyof typeof Ionicons.glyphMap;
    backgroundColor?: string;
    iconColor?: string;
    size?: number;
    style?: ViewStyle;
}

const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
    onPress,
    icon = 'add',
    backgroundColor = COLORS.primary,
    iconColor = '#FFFFFF',
    size = 56,
    style,
}) => {
    return (
        <TouchableOpacity
            style={[
                styles.fab,
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor,
                },
                style,
            ]}
            onPress={onPress}
            activeOpacity={0.8}
        >
            <Ionicons name={icon} size={28} color={iconColor} />
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    fab: {
        position: 'absolute',
        right: SPACING.lg,
        bottom: SPACING.xl,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
});

export default FloatingActionButton;
