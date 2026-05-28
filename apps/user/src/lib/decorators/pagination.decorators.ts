import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';
import { Request } from 'express';
import { Pagination } from './interfaces/pagination.interface';

export const PaginationParams = createParamDecorator(
  (data, ctx: ExecutionContext): Pagination | undefined => {
    const req: Request = ctx.switchToHttp().getRequest();
    const page = req.query.page
      ? parseInt(req.query.page as string)
      : undefined;
    const page_size = req.query.page_size
      ? parseInt(req.query.page_size as string)
      : undefined;

    if (page === undefined && page_size === undefined) {
      return undefined;
    }

    if (page !== undefined && page_size !== undefined) {
      if (isNaN(page) || page < 1 || isNaN(page_size) || page_size < 1) {
        throw new BadRequestException(
          'Invalid pagination params: page and page_size must be positive integers.',
        );
      }

      const take = page_size;
      const skip =
        page !== undefined && page_size !== undefined
          ? (page - 1) * take
          : undefined;

      return { page, page_size, skip, take };
    }
  },
);
