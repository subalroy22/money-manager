// Navigation configuration

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants';

// Import screen components (will be created in later tasks)
import DashboardScreen from '@/screens/Dashboard/DashboardScreen';
import TransactionListScreen from '@/screens/Transactions/TransactionListScreen';
import CategoryListScreen from '@/screens/Categories/CategoryListScreen';
import BudgetListScreen from '@/screens/Budgets/BudgetListScreen';
import ReportListScreen from '@/screens/Reports/ReportListScreen';

// Import common components
import LoadingScreen from '@/components/common/LoadingScreen';
import ErrorScreen from '@/components/common/ErrorScreen';

// Import hooks and context
import { useAppInitialization } from '@/hooks';
import { useApp } from '@/context';

import type {
  RootTabParamList,
  TransactionStackParamList,
  CategoryStackParamList,
  BudgetStackParamList,
  ReportStackParamList,
} from '@/models';

const Tab = createBottomTabNavigator<RootTabParamList>();
const TransactionStack =
  createNativeStackNavigator<TransactionStackParamList>();
const CategoryStack = createNativeStackNavigator<CategoryStackParamList>();
const BudgetStack = createNativeStackNavigator<BudgetStackParamList>();
const ReportStack = createNativeStackNavigator<ReportStackParamList>();

// Stack navigators for each tab
const TransactionNavigator = () => (
  <TransactionStack.Navigator>
    <TransactionStack.Screen
      name="TransactionList"
      component={TransactionListScreen}
      options={{ title: 'Transactions' }}
    />
  </TransactionStack.Navigator>
);

const CategoryNavigator = () => (
  <CategoryStack.Navigator>
    <CategoryStack.Screen
      name="CategoryList"
      component={CategoryListScreen}
      options={{ title: 'Categories' }}
    />
  </CategoryStack.Navigator>
);

const BudgetNavigator = () => (
  <BudgetStack.Navigator>
    <BudgetStack.Screen
      name="BudgetList"
      component={BudgetListScreen}
      options={{ title: 'Budgets' }}
    />
  </BudgetStack.Navigator>
);

const ReportNavigator = () => (
  <ReportStack.Navigator>
    <ReportStack.Screen
      name="ReportList"
      component={ReportListScreen}
      options={{ title: 'Reports' }}
    />
  </ReportStack.Navigator>
);

// Main tab navigator
const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'Dashboard':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Transactions':
              iconName = focused ? 'list' : 'list-outline';
              break;
            case 'Categories':
              iconName = focused ? 'folder' : 'folder-outline';
              break;
            case 'Budgets':
              iconName = focused ? 'wallet' : 'wallet-outline';
              break;
            case 'Reports':
              iconName = focused ? 'bar-chart' : 'bar-chart-outline';
              break;
            default:
              iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
        }}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionNavigator}
        options={{
          title: 'Transactions',
        }}
      />
      <Tab.Screen
        name="Categories"
        component={CategoryNavigator}
        options={{
          title: 'Categories',
        }}
      />
      <Tab.Screen
        name="Budgets"
        component={BudgetNavigator}
        options={{
          title: 'Budgets',
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportNavigator}
        options={{
          title: 'Reports',
        }}
      />
    </Tab.Navigator>
  );
};

// Root navigation component with initialization handling
export const AppNavigation = () => {
  const { isInitialized, isLoading, error } = useAppInitialization();
  const { actions } = useApp();

  // Show loading screen during initialization (without message)
  if (isLoading || !isInitialized) {
    return <LoadingScreen />;
  }

  // Show error screen if initialization failed
  if (error) {
    return (
      <ErrorScreen
        title="Initialization Failed"
        message={error}
        onRetry={() => {
          actions.setError(null);
          actions.setInitialized(false);
        }}
      />
    );
  }

  // Show main navigation once initialized
  return (
    <NavigationContainer>
      <TabNavigator />
    </NavigationContainer>
  );
};

export default AppNavigation;
