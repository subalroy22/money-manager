// Card component for consistent layout

import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, SPACING } from '@/constants';

interface CardProps {
    children: ReactNode;
    style?: ViewStyle;
    padding?: number;
    fullWidth?: boolean;
}

const Card: React.FC<CardProps> = ({
    children,
    style,
    padding = SPACING.md,
    fullWidth = false
}) => {
    return (
        <View style={[
            styles.card,
            { padding },
            fullWidth && styles.fullWidth,
            style
        ]}>
            {children}
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        marginBottom: SPACING.md,
    },
    fullWidth: {
        marginHorizontal: -SPACING.md,
        borderRadius: 0,
        elevation: 2,
        shadowOpacity: 0.05,
    },
});

export default Card;
