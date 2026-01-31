// Loading screen component

import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { COLORS } from '@/constants';

interface LoadingScreenProps {
    message?: string;
}

const LoadingScreen: React.FC<LoadingScreenProps> = () => {
    return (
        <View style={styles.container}>
            <Image
                source={require('../../../assets/icon.png')}
                style={styles.icon}
                resizeMode="contain"
            />
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    icon: {
        width: 120,
        height: 120,
    },
});

export default LoadingScreen;