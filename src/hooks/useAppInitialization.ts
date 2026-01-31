// Custom hook for app initialization

import { useEffect } from 'react';
import { useApp } from '@/context';
import { DatabaseService } from '@/services/database';

export const useAppInitialization = () => {
    const { state, dispatch } = useApp();

    useEffect(() => {
        const initializeApp = async () => {
            try {
                dispatch({ type: 'SET_LOADING', payload: true });
                dispatch({ type: 'SET_ERROR', payload: null });

                // Initialize database
                const dbService = DatabaseService.getInstance();
                await dbService.initializeDatabase();

                // Run migrations to create tables
                await dbService.runMigrations();

                dispatch({ type: 'SET_INITIALIZED', payload: true });
            } catch (error) {
                console.error('App initialization failed:', error);
                dispatch({
                    type: 'SET_ERROR',
                    payload: error instanceof Error
                        ? error.message
                        : 'Failed to initialize application'
                });
            } finally {
                dispatch({ type: 'SET_LOADING', payload: false });
            }
        };

        if (!state.isInitialized) {
            initializeApp();
        }
    }, [state.isInitialized, dispatch]);

    return {
        isInitialized: state.isInitialized,
        isLoading: state.isLoading,
        error: state.error,
    };
};
