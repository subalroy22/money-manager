// Global application context for state management

import React, { createContext, useContext, useReducer, useMemo, ReactNode } from 'react';
import { Theme, ThemeMode } from '@/models';
import { COLORS } from '@/constants';

// App State Interface
interface AppState {
    theme: Theme;
    isLoading: boolean;
    error: string | null;
    isInitialized: boolean;
}

// Action Types
type AppAction =
    | { type: 'SET_THEME'; payload: ThemeMode }
    | { type: 'SET_LOADING'; payload: boolean }
    | { type: 'SET_ERROR'; payload: string | null }
    | { type: 'SET_INITIALIZED'; payload: boolean }
    | { type: 'RESET_STATE' };

// Initial State
const createTheme = (mode: ThemeMode): Theme => ({
    mode,
    colors: mode === 'dark' ? COLORS.dark : {
        primary: COLORS.primary,
        secondary: COLORS.secondary,
        success: COLORS.success,
        warning: COLORS.warning,
        error: COLORS.error,
        background: COLORS.background,
        surface: COLORS.surface,
        text: COLORS.text,
        textSecondary: COLORS.textSecondary,
        border: COLORS.border,
        disabled: COLORS.disabled,
    },
});

const initialState: AppState = {
    theme: createTheme('light'),
    isLoading: false,
    error: null,
    isInitialized: false,
};

// Reducer
const appReducer = (state: AppState, action: AppAction): AppState => {
    switch (action.type) {
        case 'SET_THEME':
            return {
                ...state,
                theme: createTheme(action.payload),
            };
        case 'SET_LOADING':
            return {
                ...state,
                isLoading: action.payload,
            };
        case 'SET_ERROR':
            return {
                ...state,
                error: action.payload,
            };
        case 'SET_INITIALIZED':
            return {
                ...state,
                isInitialized: action.payload,
            };
        case 'RESET_STATE':
            return initialState;
        default:
            return state;
    }
};

// Context Interface
interface AppContextType {
    state: AppState;
    dispatch: React.Dispatch<AppAction>;
    actions: {
        setTheme: (mode: ThemeMode) => void;
        setLoading: (loading: boolean) => void;
        setError: (error: string | null) => void;
        setInitialized: (initialized: boolean) => void;
        resetState: () => void;
    };
}

// Create Context
const AppContext = createContext<AppContextType | undefined>(undefined);

// Provider Props
interface AppProviderProps {
    children: ReactNode;
}

// Provider Component
export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
    const [state, dispatch] = useReducer(appReducer, initialState);

    const actions = useMemo(() => ({
        setTheme: (mode: ThemeMode) => dispatch({ type: 'SET_THEME', payload: mode }),
        setLoading: (loading: boolean) => dispatch({ type: 'SET_LOADING', payload: loading }),
        setError: (error: string | null) => dispatch({ type: 'SET_ERROR', payload: error }),
        setInitialized: (initialized: boolean) => dispatch({ type: 'SET_INITIALIZED', payload: initialized }),
        resetState: () => dispatch({ type: 'RESET_STATE' }),
    }), []);

    const contextValue: AppContextType = useMemo(() => ({
        state,
        dispatch,
        actions,
    }), [state, actions]);

    return (
        <AppContext.Provider value={contextValue}>
            {children}
        </AppContext.Provider>
    );
};

// Custom Hook
export const useApp = (): AppContextType => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
};

export default AppContext;