# Field Validation Error Handling

## Overview

This backend now provides **field-specific error responses** for all POST and PATCH endpoints (starting with Admin) to make frontend form validation easy and user-friendly.

## Error Response Format

When a validation error occurs (e.g., duplicate email, weak password, non-unique CIN), the backend responds with:

```json
{
  "statusCode": 409,
  "error": "Conflict",
  "message": [
    { "field": "email", "message": "Admin with this email already exists" }
  ]
}
```

- `statusCode`: HTTP status code (e.g., 409 for conflict, 400 for bad request)
- `error`: Error type
- `message`: **Array of objects**, each with:
  - `field`: The form field with the error (e.g., "email", "cin", "password")
  - `message`: Human-readable error message

Multiple errors can be returned at once:
```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": [
    { "field": "email", "message": "Email already in use" },
    { "field": "password", "message": "Password is too weak." }
  ]
}
```

## Frontend Usage

- On form submission, if the backend returns an error with a `message` array, display each error message **under the corresponding input field**.
- Use the `field` property to map the error to the correct input.

## Backend Usage

- Use the `FieldValidationException` to throw field-specific errors in your service methods.
- Example:
  ```ts
  throw new FieldValidationException(
    [{ field: 'email', message: 'Email already in use' }],
    HttpStatus.CONFLICT
  );
  ```
- For multiple errors:
  ```ts
  throw new FieldValidationException([
    { field: 'email', message: 'Email already in use' },
    { field: 'cin', message: 'CIN already in use' }
  ], HttpStatus.CONFLICT);
  ```

## Extending to Other Entities

- This pattern should be used for **all entities** (Admin, Student, Teacher, etc.) for POST and PATCH endpoints.
- Always return field-specific errors for unique constraints, weak passwords, or any other validation.

## Example (Admin)

- Duplicate email: `{ field: "email", message: "Admin with this email already exists" }`
- Duplicate CIN: `{ field: "cin", message: "Admin with this CIN already exists" }`
- Weak password: `{ field: "password", message: "Password is too weak. It must be at least 8 characters and include uppercase, lowercase, number, and special character." }`

---

**This makes it easy for the frontend to show precise error messages under each input.**
