import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

import {
  QueryPaginationDto,
  TransformContext,
} from '../../lib/types/common-types';

export class QueryAdminsDto extends QueryPaginationDto {
  @IsString()
  @IsOptional()
  search: string;

  @Transform(({ value }: TransformContext) => {
    return value == 'true' ? true : false;
  })
  @IsBoolean()
  @IsOptional()
  status: boolean;

  @IsString()
  @IsOptional()
  role_id: string;

  @IsOptional()
  @IsEnum(['NORMAL', 'WALLET', 'DEV'], {
    message: 'Admin Type should be SUPER or NORMAl or DEV or WALLET',
  })
  type: 'NORMAL' | 'WALLET' | 'DEV';
}
