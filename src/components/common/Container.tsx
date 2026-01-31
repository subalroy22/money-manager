// Container component for responsive layouts

import React, { ReactNode } from 'react';
import { View, ScrollView, StyleSheet, ViewStyle } from 'react-native';
import { SPACING } from '@/constants';

interface ContainerProps {
    children: ReactNode;
    scrollable?: boolean;
    style?: ViewStyle;
    padding?: number;
    centered?: boolean;
}

const Container: React.FC<ContainerProps> = ({
    children,
    scrollable = false,
    style,
    padding = SPACING.md,
    centered = false,
}) => {
    const containerStyle = [
        styles.container,
        { padding },
        centered && styles.centered,
        style,
    ];

    if (scrollable) {
        return (
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={containerStyle}
                showsVerticalScrollIndicator={false}
            >
                {children}
            </ScrollView>
        );
    }

    return <View style={containerStyle}>{children}</View>;
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F7FA',
    },
    scrollView: {
        flex: 1,
        backgroundColor: '#F5F7FA',
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});

export default Container;
