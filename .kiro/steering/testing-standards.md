---
inclusion: always
---

# Testing Standards & Guidelines

## Core Testing Principles
- **Critical First**: Always prioritize authentication, security, and user management tests
- **Approval Required**: All test executions require user approval before running
- **Coverage Target**: Minimum 80% code coverage for production deployment
- **Security Focus**: Every test must validate security constraints

## Test Execution Rules
1. **Pre-Test Validation**: Check if related services are running
2. **Environment Check**: Verify test database and environment variables
3. **Approval Gate**: Present test plan and wait for user confirmation
4. **Result Reporting**: Always provide clear pass/fail status with details
5. **Cleanup**: Reset test environment after execution

## Critical Test Categories (Priority Order)
1. **Authentication & Security** - JWT, passwords, role-based access
2. **User Management** - CRUD operations, relationships, data integrity
3. **Core Academic Features** - Timetables, classes, attendance
4. **API Endpoints** - All REST endpoints with proper error handling
5. **Database Operations** - Migrations, seeds, data consistency
6. **Integration Tests** - Service interactions and external dependencies

## Test Commands Available
```bash
# Unit Tests
npm run test                    # All unit tests
npm run test:cov               # With coverage report
npm run test:watch             # Watch mode
npm run test:timetable         # Specific module

# Integration & E2E
npm run test:e2e               # End-to-end tests
npm run test:integration       # Integration tests

# Database Tests
npm run migration:run          # Test migrations
npm run migration:revert       # Test rollbacks
npm run seed:database          # Test data seeding
npm run db:init               # Full database setup
```

## Approval Process
Before executing any test suite:
1. Present test scope and expected duration
2. Show which services/databases will be affected
3. Explain potential risks or side effects
4. Wait for explicit user approval
5. Provide real-time progress updates
6. Report final results with actionable insights