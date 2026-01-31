# DatabaseService

The DatabaseService provides a centralized interface for all SQLite operations in the Money Manager application.

## Features

- **Singleton Pattern**: Ensures single database connection throughout the app
- **Connection Management**: Automatic connection initialization and cleanup
- **Error Handling**: Comprehensive error handling with typed database errors
- **Transaction Support**: Multi-statement transactions with automatic rollback
- **Migration System**: Version-controlled database schema migrations
- **Type Safety**: TypeScript interfaces for all database operations

## Usage

### Basic Setup

```typescript
import { databaseService } from '../services/database';

// Initialize the database (usually done at app startup)
await databaseService.initializeDatabase();

// Run any pending migrations
await databaseService.runMigrations();
```

### Query Operations

```typescript
// Execute SELECT queries
const transactions = await databaseService.executeQuery(
  'SELECT * FROM transactions WHERE type = ?',
  ['expense']
);

// Execute INSERT/UPDATE/DELETE queries
const rowsAffected = await databaseService.executeUpdate(
  'INSERT INTO categories (name, type) VALUES (?, ?)',
  ['Food', 'expense']
);

// Get last inserted ID
const newId = await databaseService.getLastInsertId(
  'INSERT INTO transactions (amount, type, category_id, date) VALUES (?, ?, ?, ?)',
  [100.50, 'expense', 1, '2024-01-15']
);
```

### Transaction Operations

```typescript
// Execute multiple operations in a transaction
await databaseService.executeTransaction([
  {
    sql: 'INSERT INTO categories (name, type) VALUES (?, ?)',
    params: ['Groceries', 'expense']
  },
  {
    sql: 'UPDATE budgets SET monthly_limit = ? WHERE category_id = ?',
    params: [500, 1]
  }
]);
```

### Error Handling

```typescript
try {
  await databaseService.executeQuery('SELECT * FROM transactions');
} catch (error) {
  if (error instanceof DatabaseError) {
    console.error('Database operation failed:', error.message);
    
    // Handle specific constraint violations
    if (error.constraint === 'FOREIGN_KEY') {
      // Handle foreign key constraint violation
    } else if (error.constraint === 'UNIQUE') {
      // Handle unique constraint violation
    }
  }
}
```

### Connection Management

```typescript
// Check connection status
if (databaseService.isConnected()) {
  // Database is ready for operations
}

// Close connection (usually done at app shutdown)
await databaseService.closeConnection();
```

## Requirements Satisfied

- **Requirement 1.1**: SQLite via expo-sqlite as exclusive database technology
- **Requirement 1.5**: Database initialization when application starts
- **Requirement 10.4**: Safe database migrations with version tracking

## Next Steps

The DatabaseService is ready for use. The next task (2.3) will implement the actual database schema and migration system that will work with this service.