import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class AdminDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @IsString()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  login_id: string;

  @IsString()
  @Matches(/^\+?[0-9]{7,15}$/, {
    message:
      'Phone number must be valid and contain 7 to 15 digits (optionally starting with +)',
  })
  phone: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  password: string;

  @IsOptional()
  @IsString()
  @ValidateIf((obj: AdminDto) => obj.profile_image_url != null)
  profile_image_url: string;

  @IsString()
  @IsNotEmpty()
  @IsUUID()
  @ValidateIf(
    (obj: AdminDto) =>
      obj.type !== 'SUPER' && obj.type !== 'DEV' && obj.role_id != null,
  )
  role_id: string;

  @IsEnum(['SUPER', 'NORMAL', 'DEV', 'WALLET'], {
    message: 'Admin Type should be SUPER or NORMAl or DEV or WALLET',
  })
  type: 'SUPER' | 'NORMAL' | 'DEV' | 'WALLET';

  @IsOptional()
  @IsBoolean()
  status: boolean;
}

export class ProfilePhotoUpdateDto {
  @IsString()
  @IsUrl()
  @ValidateIf((obj: ProfilePhotoUpdateDto) => obj.profile_image_url != null)
  profile_image_url: string;
}

export class ChangePasswordDto {
  @IsOptional()
  @IsString()
  old_password: string;

  @IsNotEmpty()
  @IsString()
  new_password: string;
}
