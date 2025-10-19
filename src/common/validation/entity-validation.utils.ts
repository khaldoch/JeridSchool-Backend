import { Repository } from 'typeorm';
import { HttpStatus } from '@nestjs/common';
import { FieldValidationException } from '../exceptions/field-validation.exception';

/**
 * Checks if a field value is unique in the given repository.
 * Throws FieldValidationException if not unique.
 * @param repository TypeORM repository
 * @param field Field name (e.g., 'email', 'cin')
 * @param value Value to check
 * @param entityLabel Human-readable entity name (e.g., 'Admin', 'Student')
 * @param excludeId Optional: ID to exclude from uniqueness check (for updates)
 */
export async function checkUniqueField<T>(
  repository: Repository<T>,
  field: keyof T,
  value: any,
  entityLabel: string,
  excludeId?: string,
) {
  let existing: T | null = null;
  if (excludeId) {
    // For update: find entity with the same field value and different id
    // Use the query builder to handle the "not equal" condition
    existing = await repository
      .createQueryBuilder('entity')
      .where(`entity.${String(field)} = :value`, { value })
      .andWhere('entity.id != :excludeId', { excludeId })
      .getOne();
  } else {
    // For create: just check the field
    existing = await repository.findOne({
      where: { [String(field)]: value } as any,
    });
  }
  if (existing) {
    throw new FieldValidationException(
      [
        {
          field: String(field),
          message: `${entityLabel} with this ${String(field)} already exists`,
        },
      ],
      HttpStatus.CONFLICT,
    );
  }
}

/**
 * Checks password strength.
 * Throws FieldValidationException if password is weak.
 * @param password Password string
 * @param minLength Minimum length (default: 8)
 */
export function checkPasswordStrength(
  password: string,
  minLength = 8,
  field = 'password',
) {
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
  if (!passwordRegex.test(password)) {
    throw new FieldValidationException(
      [
        {
          field,
          message: `Password is too weak. It must be at least ${minLength} characters and include uppercase, lowercase, number, and special character.`,
        },
      ],
      HttpStatus.BAD_REQUEST,
    );
  }
}

/**
 * Checks if the birthday is at least minAge years ago.
 * Throws FieldValidationException if age is less than minAge.
 * @param birthday Date string or Date object
 * @param minAge Minimum age in years (default: 5)
 * @param field Field name (default: 'birthday')
 */
export function checkBirthdayMinimumAge(
  birthday: string | Date,
  minAge = 5,
  field = 'birthday',
) {
  const birthDate = new Date(birthday);
  const now = new Date();
  const age =
    now.getFullYear() -
    birthDate.getFullYear() -
    (now.getMonth() < birthDate.getMonth() ||
    (now.getMonth() === birthDate.getMonth() &&
      now.getDate() < birthDate.getDate())
      ? 1
      : 0);

  if (isNaN(birthDate.getTime()) || age < minAge) {
    throw new FieldValidationException(
      [
        {
          field,
          message: `Age must be at least ${minAge} years.`,
        },
      ],
      HttpStatus.BAD_REQUEST,
    );
  }
}
