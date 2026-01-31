/**
 * Test setup file for Jest
 * 
 * This file is run before each test suite to set up the testing environment.
 */

// Mock expo-sqlite for testing
jest.mock('expo-sqlite', () => ({
    openDatabaseAsync: jest.fn(() => Promise.resolve({
        execAsync: jest.fn(),
        getAllAsync: jest.fn(),
        runAsync: jest.fn(),
        withTransactionAsync: jest.fn(),
        closeAsync: jest.fn()
    }))
}));

// Global test utilities
global.console = {
    ...console,
    // Suppress console.log in tests unless explicitly needed
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
};