import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export enum MAIL_TYPE {
  BILLING = 'BILLING',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  OVERDUE = 'OVERDUE',
}

export enum STORE_REDIS_KEY {
  OVERDUE_STORE = 'osm_overdue_stores',
  PUBLISH_STORE = 'osm_publish_stores',
  ARCHIVE_STORE = 'osm_archive_stores',
}

export const domConfig = {
  ALLOWED_TAGS: [
    'a',
    'b',
    'i',
    'em',
    'strong',
    'p',
    'ul',
    'ol',
    'li',
    'tr',
    'td',
    'th',
    'div',
    'span',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'br',
  ],
  ALLOWED_ATTR: [
    'href',
    'src',
    'alt',
    'title',
    'width',
    'height',
    'class',
    'id',
    'name',
    'allowfullscreen',
    'style',
  ],
};

export interface TransformContext {
  value: unknown;
}

export class QueryPaginationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page_size?: number;
}
