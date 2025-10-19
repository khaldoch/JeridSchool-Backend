---
inclusion: always
---

# Test Execution Workflow

## Pre-Execution Checklist
Before running any tests, I will:

1. **Environment Validation**
   - Check if test database is accessible
   - Verify required environment variables
   - Confirm no production data will be affected
   - Check if development server is running

2. **Test Scope Presentation**
   - Show exactly which tests will run
   - Estimate execution time
   - List services that will be affected
   - Highlight any potential risks

3. **User Approval Gate**
   - Present clear test plan
   - Wait for explicit "yes" or "approve" from user
   - Allow user to modify scope if needed
   - Proceed only after confirmation

## Test Execution Process

### Step 1: Pre-Test Setup
```bash
# Check environment
npm run test -- --listTests
# Verify database connection
npm run db:init
```

### Step 2: Execute with Progress Updates
- Run tests in priority order
- Provide real-time status updates
- Report failures immediately
- Continue or stop based on user preference

### Step 3: Post-Test Reporting
- Coverage report summary
- Pass/fail breakdown by category
- Security findings (if any)
- Performance metrics
- Recommended next actions

## Test Categories & Commands

### Critical Tests (Require Immediate Approval)
- `npm run test auth` - Authentication tests
- `npm run test:e2e` - End-to-end user flows
- `npm run migration:run` - Database migration tests

### Standard Tests (Batch Approval OK)
- `npm run test` - Unit tests
- `npm run test:cov` - Coverage analysis
- `npm run test:integration` - Integration tests

### Safe Tests (Minimal Risk)
- `npm run lint` - Code quality checks
- `npm run format` - Code formatting
- Static analysis tools

## Approval Language Recognition
I will recognize these phrases as approval:
- "yes", "approve", "go ahead", "run it"
- "proceed", "execute", "start testing"
- "ok", "fine", "do it"

I will ask for clarification on:
- "maybe", "not sure", "later"
- Any conditional responses
- Requests to modify scope

## Emergency Procedures
If tests fail critically:
1. Stop execution immediately
2. Report failure details
3. Suggest rollback if needed
4. Wait for user guidance
5. Document issues for future reference