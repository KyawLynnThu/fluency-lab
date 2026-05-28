import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiResponse } from './interfaces/response.interface';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor() { }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal Server Error';
    let devMessage: Record<string, unknown> | null = null;
    let errorData: unknown = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const responseBody = exception.getResponse();
      message = exception.message;

      if (typeof responseBody === 'object' && responseBody !== null) {
        const responseObj = responseBody as Record<string, unknown>;
        errorData = responseObj.data ?? null;
        devMessage = responseObj; // Use object directly
      } else {
        devMessage = { message: String(responseBody) }; // Wrap string in an object
      }
    } else {
      devMessage = { message: String(exception) }; // Fallback for non-HttpExceptions
    }

    const errorResponse: ApiResponse<null> = {
      meta: {
        success: false,
        message: message,
        devMessage: devMessage,
      },
      body: errorData as null,
    };

    response.status(status).json(errorResponse);
  }
}
