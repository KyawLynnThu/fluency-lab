import { Type } from 'class-transformer';
import { IsArray, IsString, IsNotEmpty } from 'class-validator';

export class RolesDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsArray({ message: 'Permissions must be an array' })
  @IsString({ each: true, message: 'Each permission must be a string' })
  @Type(() => String)
  permission_ids: string[];
}
