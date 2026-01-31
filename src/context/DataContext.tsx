// Data context for managing financial data state

import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { Transaction, Category, Budget, DashboardData } from '@/models';

// Data State Interface
interface DataState {
    transactions: Transaction[];
    categories: Category[];
    budgets: Budget[];
    dashboardData: DashboardData | null;
    lastUpdated: string | null;
}

// Action Types
type DataAction =
    | { type: 'SET_TRANSACTIONS'; payload: Transaction[] }
    | { type: 'ADD_TRANSACTION'; payload: Transaction }
    | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
    | { type: 'DELETE_TRANSACTION'; payload: number }
    | { type: 'SET_CATEGORIES'; payload: Category[] }
    | { type: 'ADD_CATEGORY'; payload: Category }
    | { type: 'UPDATE_CATEGORY'; payload: Category }
    | { type: 'DELETE_CATEGORY'; payload: number }
    | { type: 'SET_BUDGETS'; payload: Budget[] }
    | { type: 'ADD_BUDGET'; payload: Budget }
    | { type: 'UPDATE_BUDGET'; payload: Budget }
    | { type: 'DELETE_BUDGET'; payload: number }
    | { type: 'SET_DASHBOARD_DATA'; payload: DashboardData }
    | { type: 'REFRESH_DATA' };

// Initial State
const initialState: DataState = {
    transactions: [],
    categories: [],
    budgets: [],
    dashboardData: null,
    lastUpdated: null,
};

// Reducer
const dataReducer = (state: DataState, action: DataAction): DataState => {
    switch (action.type) {
        case 'SET_TRANSACTIONS':
            return {
                ...state,
                transactions: action.payload,
                lastUpdated: new Date().toISOString(),
            };
        case 'ADD_TRANSACTION':
            return {
                ...state,
                transactions: [...state.transactions, action.payload],
                lastUpdated: new Date().toISOString(),
            };
        case 'UPDATE_TRANSACTION':
            return {
                ...state,
                transactions: state.transactions.map(t =>
                    t.id === action.payload.id ? action.payload : t
                ),
                lastUpdated: new Date().toISOString(),
            };
        case 'DELETE_TRANSACTION':
            return {
                ...state,
                transactions: state.transactions.filter(t => t.id !== action.payload),
                lastUpdated: new Date().toISOString(),
            };
        case 'SET_CATEGORIES':
            return {
                ...state,
                categories: action.payload,
                lastUpdated: new Date().toISOString(),
            };
        case 'ADD_CATEGORY':
            return {
                ...state,
                categories: [...state.categories, action.payload],
                lastUpdated: new Date().toISOString(),
            };
        case 'UPDATE_CATEGORY':
            return {
                ...state,
                categories: state.categories.map(c =>
                    c.id === action.payload.id ? action.payload : c
                ),
                lastUpdated: new Date().toISOString(),
            };
        case 'DELETE_CATEGORY':
            return {
                ...state,
                categories: state.categories.filter(c => c.id !== action.payload),
                lastUpdated: new Date().toISOString(),
            };
        case 'SET_BUDGETS':
            return {
                ...state,
                budgets: action.payload,
                lastUpdated: new Date().toISOString(),
            };
        case 'ADD_BUDGET':
            return {
                ...state,
                budgets: [...state.budgets, action.payload],
                lastUpdated: new Date().toISOString(),
            };
        case 'UPDATE_BUDGET':
            return {
                ...state,
                budgets: state.budgets.map(b =>
                    b.id === action.payload.id ? action.payload : b
                ),
                lastUpdated: new Date().toISOString(),
            };
        case 'DELETE_BUDGET':
            return {
                ...state,
                budgets: state.budgets.filter(b => b.id !== action.payload),
                lastUpdated: new Date().toISOString(),
            };
        case 'SET_DASHBOARD_DATA':
            return {
                ...state,
                dashboardData: action.payload,
                lastUpdated: new Date().toISOString(),
            };
        case 'REFRESH_DATA':
            return {
                ...state,
                lastUpdated: new Date().toISOString(),
            };
        default:
            return state;
    }
};

// Context Interface
interface DataContextType {
    state: DataState;
    dispatch: React.Dispatch<DataAction>;
    actions: {
        setTransactions: (transactions: Transaction[]) => void;
        addTransaction: (transaction: Transaction) => void;
        updateTransaction: (transaction: Transaction) => void;
        deleteTransaction: (id: number) => void;
        setCategories: (categories: Category[]) => void;
        addCategory: (category: Category) => void;
        updateCategory: (category: Category) => void;
        deleteCategory: (id: number) => void;
        setBudgets: (budgets: Budget[]) => void;
        addBudget: (budget: Budget) => void;
        updateBudget: (budget: Budget) => void;
        deleteBudget: (id: number) => void;
        setDashboardData: (data: DashboardData) => void;
        refreshData: () => void;
    };
}

// Create Context
const DataContext = createContext<DataContextType | undefined>(undefined);

// Provider Props
interface DataProviderProps {
    children: ReactNode;
}

// Provider Component
export const DataProvider: React.FC<DataProviderProps> = ({ children }) => {
    const [state, dispatch] = useReducer(dataReducer, initialState);

    const actions = {
        setTransactions: (transactions: Transaction[]) =>
            dispatch({ type: 'SET_TRANSACTIONS', payload: transactions }),
        addTransaction: (transaction: Transaction) =>
            dispatch({ type: 'ADD_TRANSACTION', payload: transaction }),
        updateTransaction: (transaction: Transaction) =>
            dispatch({ type: 'UPDATE_TRANSACTION', payload: transaction }),
        deleteTransaction: (id: number) =>
            dispatch({ type: 'DELETE_TRANSACTION', payload: id }),
        setCategories: (categories: Category[]) =>
            dispatch({ type: 'SET_CATEGORIES', payload: categories }),
        addCategory: (category: Category) =>
            dispatch({ type: 'ADD_CATEGORY', payload: category }),
        updateCategory: (category: Category) =>
            dispatch({ type: 'UPDATE_CATEGORY', payload: category }),
        deleteCategory: (id: number) =>
            dispatch({ type: 'DELETE_CATEGORY', payload: id }),
        setBudgets: (budgets: Budget[]) =>
            dispatch({ type: 'SET_BUDGETS', payload: budgets }),
        addBudget: (budget: Budget) =>
            dispatch({ type: 'ADD_BUDGET', payload: budget }),
        updateBudget: (budget: Budget) =>
            dispatch({ type: 'UPDATE_BUDGET', payload: budget }),
        deleteBudget: (id: number) =>
            dispatch({ type: 'DELETE_BUDGET', payload: id }),
        setDashboardData: (data: DashboardData) =>
            dispatch({ type: 'SET_DASHBOARD_DATA', payload: data }),
        refreshData: () =>
            dispatch({ type: 'REFRESH_DATA' }),
    };

    const contextValue: DataContextType = {
        state,
        dispatch,
        actions,
    };

    return (
        <DataContext.Provider value={contextValue}>
            {children}
        </DataContext.Provider>
    );
};

// Custom Hook
export const useData = (): DataContextType => {
    const context = useContext(DataContext);
    if (context === undefined) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};

export default DataContext;