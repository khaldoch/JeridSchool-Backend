import { HttpException, HttpStatus } from '@nestjs/common';

export interface FieldError {
  field: string;
  message: string;
}

export class FieldValidationException extends HttpException {
  constructor(
    errors: FieldError[],
    status: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super(
      {
        statusCode: status,
        error: HttpStatus[status],
        message: errors,
      },
      status,
    );
  }
}
