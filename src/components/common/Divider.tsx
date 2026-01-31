// Divider component

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, SPACING } from '@/constants';

interface DividerProps {
    style?: ViewStyle;
    vertical?: boolean;
    spacing?: number;
}

const Divider: React.FC<DividerProps> = ({
    style,
    vertical = false,
    spacing = SPACING.md,
}) => {
    return (
        <View
            style={[
                styles.divider,
                vertical ? styles.vertical : styles.horizontal,
                vertical
                    ? { marginHorizontal: spacing }
                    : { marginVertical: spacing },
                style,
            ]}
        />
    );
};

const styles = StyleSheet.create({
    divider: {
        backgroundColor: COLORS.border,
    },
    horizontal: {
        height: 1,
        width: '100%',
    },
    vertical: {
        width: 1,
        height: '100%',
    },
});

export default Divider;
