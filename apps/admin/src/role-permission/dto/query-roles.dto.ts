import { IsOptional, IsString } from 'class-validator';

import { QueryPaginationDto } from '../../lib/types/common-types';

export class QueryRolessDto extends QueryPaginationDto {
  @IsString()
  @IsOptional()
  search: string;
}
