// Core data models and types

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: number;
  type: TransactionType;
  amount: number;
  categoryId: number;
  categoryName: string;
  date: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTransactionRequest {
  type: TransactionType;
  amount: number;
  categoryId: number;
  date: string;
  note?: string;
}

export interface UpdateTransactionRequest {
  type?: TransactionType;
  amount?: number;
  categoryId?: number;
  date?: string;
  note?: string;
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryIds?: number[];
  startDate?: string;
  endDate?: string;
}

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  isDefault: boolean;
  createdAt: string;
}

export interface CreateCategoryRequest {
  name: string;
  type: TransactionType;
}

export interface UpdateCategoryRequest {
  name?: string;
}

export interface Budget {
  id: number;
  categoryId: number;
  categoryName: string;
  monthlyLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetUsage {
  budgetId: number;
  categoryName: string;
  monthlyLimit: number;
  spentAmount: number;
  remainingAmount: number;
  percentageUsed: number;
  isOverBudget: boolean;
}

export interface CreateBudgetRequest {
  categoryId: number;
  monthlyLimit: number;
}

export interface UpdateBudgetRequest {
  monthlyLimit?: number;
}

export interface MonthlyReport {
  month: number;
  year: number;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  transactionCount: number;
  categoryBreakdown: CategoryBreakdown[];
}

export interface YearlyReport {
  year: number;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  monthlyData: MonthlyData[];
  topCategories: CategoryBreakdown[];
}

export interface CategoryBreakdown {
  categoryId: number;
  categoryName: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

export interface MonthlyData {
  month: number;
  income: number;
  expenses: number;
  balance: number;
}

export interface DashboardData {
  currentMonth: {
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
  };
  recentTransactions: Transaction[];
  categoryBreakdown: CategoryBreakdown[];
}

// Database-related types
export interface DatabaseError extends Error {
  code?: string;
  constraint?: string;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Form validation types
export interface ValidationError {
  field: string;
  message: string;
}

export interface FormState<T> {
  values: T;
  errors: ValidationError[];
  isSubmitting: boolean;
  isValid: boolean;
}

// Theme types
export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  colors: {
    primary: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    disabled: string;
  };
}

// Navigation types
export type RootTabParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Categories: undefined;
  Budgets: undefined;
  Reports: undefined;
};

export type TransactionStackParamList = {
  TransactionList: undefined;
  TransactionForm: { transactionId?: number };
};

export type CategoryStackParamList = {
  CategoryList: undefined;
  CategoryForm: { categoryId?: number };
};

export type BudgetStackParamList = {
  BudgetList: undefined;
  BudgetForm: { budgetId?: number };
};

export type ReportStackParamList = {
  ReportList: undefined;
  ReportDetail: { reportType: 'monthly' | 'yearly'; period: string };
};
