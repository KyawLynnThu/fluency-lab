import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';
import { Request } from 'express';

export interface Sorting {
  property: string;
  direction: string;
}

export const SortingParams = createParamDecorator(
  (validParams: string[], ctx: ExecutionContext): Sorting[] | null => {
    const req: Request = ctx.switchToHttp().getRequest();
    const sortQuery = req.query.sort as string;

    if (!sortQuery) {
      return null;
    }

    if (!Array.isArray(validParams)) {
      throw new BadRequestException(
        'Invalid sort parameter: validParams must be an array',
      );
    }

    // Split multiple sort parameters by comma
    const sortPairs = sortQuery.split(',');

    const sortPattern = /^([\w]+):(asc|desc)$/;
    const sorting: Sorting[] = [];

    for (const pair of sortPairs) {
      if (!pair.match(sortPattern)) {
        throw new BadRequestException(
          `Invalid sort parameter format: ${pair}. Expected format: field:asc|desc`,
        );
      }

      const [property, direction] = pair.split(':');
      if (!validParams.includes(property)) {
        throw new BadRequestException(`Invalid sort property: ${property}`);
      }

      sorting.push({ property, direction });
    }

    return sorting;
  },
);
