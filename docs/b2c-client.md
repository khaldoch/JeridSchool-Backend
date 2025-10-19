# B2C Client Module Documentation

## Overview

The B2C Client module provides functionality for managing Business-to-Consumer (B2C) clients in the Jerid School system. B2C clients are similar to regular students but with a simplified data model designed for external users who are not part of the traditional school structure.

B2C clients have the following key characteristics:
- No CIN (National Identification Number) requirement
- Include a SchoolName field to track their external school
- Default establishment ID is set to `ac32b3ce-106b-4c57-a840-69d530479171`
- Simplified profile without parent, class, grade level, or payment status associations

## Data Model

### B2CClientProfile Entity

The `B2CClientProfile` entity stores B2C client-specific properties:

```typescript
@Entity('b2c_client_profile')
export class B2CClientProfile extends BaseEntity {
  @OneToOne('UserEntity', 'b2cClientProfile', { eager: true })
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column({ name: 'userId' })
  userId: string;

  @Column({ nullable: true })
  enrolledDate: Date;

  @Column({ nullable: true })
  schoolName: string;

  @ManyToOne('Etablissement', 'b2cClientProfiles')
  @JoinColumn()
  etablissement: Etablissement;

  @Column({ nullable: true })
  etablissementId: string;
}
```

### B2CClient Class

The `B2CClient` class is a wrapper that combines properties from both `UserEntity` and `B2CClientProfile`:

```typescript
export class B2CClient {
  // User properties
  id: string;
  firstname: string;
  avatar: string;
  lastname: string;
  password: string;
  role: Role;
  email: string;
  gender: string;
  birthday: Date;
  isActive: boolean;
  userOnboarding: boolean;
  address: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
  etablissementId: string;

  // B2CClient-specific properties
  enrolledDate: Date;
  schoolName: string;
  etablissement: Etablissement;
}
```

## DTOs

### CreateB2CClientDto

```typescript
export class CreateB2CClientDto extends BaseUserDto {
  @ApiProperty({
    description: 'The role of the user',
    enum: Role,
    enumName: 'Role',
    default: Role.B2C_CLIENT,
  })
  @IsEnum(Role)
  @IsOptional()
  role: Role = Role.B2C_CLIENT;

  @ApiProperty({ example: '2024-01-01', required: false })
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  enrolledDate?: Date;

  @ApiProperty({ example: 'High School Name', required: false })
  @IsString()
  @IsOptional()
  schoolName?: string;

  @ApiProperty({
    example: 'ac32b3ce-106b-4c57-a840-69d530479171',
    required: false,
    default: 'ac32b3ce-106b-4c57-a840-69d530479171',
  })
  @IsUUID()
  @IsOptional()
  etablissementId: string = 'ac32b3ce-106b-4c57-a840-69d530479171';
}
```

### UpdateB2CClientDto

Extends `PartialType(CreateB2CClientDto)` to make all fields optional for updates.

## API Endpoints

| Method | Endpoint | Description | Roles |
|--------|----------|-------------|-------|
| GET | `/b2c-client` | Get all B2C clients | ADMIN, SUPER_ADMIN |
| GET | `/b2c-client/:id` | Get a B2C client by ID | ADMIN, TEACHER, B2C_CLIENT |
| POST | `/b2c-client` | Create a new B2C client | ADMIN |
| POST | `/b2c-client/register` | Register a new B2C client (public endpoint) | Public (no authentication) |
| PATCH | `/b2c-client/:id` | Update a B2C client | ADMIN, B2C_CLIENT |
| DELETE | `/b2c-client/:id` | Delete a B2C client | ADMIN |
| GET | `/b2c-client/profile` | Get current B2C client profile | B2C_CLIENT |
| GET | `/b2c-client/search-by-name` | Search for B2C clients by name | ADMIN, TEACHER |

## Authorization Rules

- **ADMIN**: Can manage B2C clients within their establishment
- **SUPER_ADMIN**: Can view all B2C clients across all establishments
- **TEACHER**: Can view and search for B2C clients within their establishment
- **B2C_CLIENT**: Can view and update their own profile

## Usage Examples

### Public Registration for B2C Clients

```typescript
// Example request to /b2c-client/register (public endpoint)
fetch('/b2c-client/register', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    firstname: "John",
    lastname: "Doe",
    email: "john.doe@example.com",
    password: "SecurePassword123!",
    gender: "Male",
    birthday: "2000-01-01",
    phone: "+1234567890",
    address: "123 Main St",
    schoolName: "External High School"
  })
})
.then(response => response.json())
.then(data => console.log(data));

// The etablissementId will default to 'ac32b3ce-106b-4c57-a840-69d530479171'
// CIN is optional for B2C clients
```

### Admin Creating a B2C Client

```typescript
// Example request body (requires authentication)
const createB2CClientDto = {
  firstname: "John",
  lastname: "Doe",
  email: "john.doe@example.com",
  password: "SecurePassword123!",
  gender: "Male",
  birthday: "2000-01-01",
  phone: "+1234567890",
  address: "123 Main St",
  schoolName: "External High School"
};

// The etablissementId will default to 'ac32b3ce-106b-4c57-a840-69d530479171'
```

### Updating a B2C Client

```typescript
// Example request body for updating a B2C client
const updateB2CClientDto = {
  firstname: "John",
  lastname: "Smith", // Changed last name
  email: "john.smith@example.com", // Changed email
  schoolName: "New High School" // Changed school name
};
```

## Implementation Details

1. **User Creation**: When a B2C client is created, both a `UserEntity` and a `B2CClientProfile` are created.
2. **Default Establishment**: All B2C clients are assigned to establishment ID `ac32b3ce-106b-4c57-a840-69d530479171` by default.
3. **No CIN**: B2C clients do not require a CIN (National Identification Number).
4. **Welcome Email**: When a B2C client is created, a welcome email is sent with their access credentials.
5. **Role Assignment**: B2C clients are automatically assigned the `B2C_CLIENT` role.

## Differences from Regular Students

| Feature | Regular Student | B2C Client |
|---------|----------------|------------|
| CIN | Required | Optional |
| School | Internal (Jerid School) | External (tracked via SchoolName) |
| Parent Association | Yes | No |
| Class Association | Yes | No |
| Grade Level | Yes | No |
| Payment Status | Yes | No |
| Default Establishment | None | `ac32b3ce-106b-4c57-a840-69d530479171` |
| Registration | Requires admin | Public registration available |
