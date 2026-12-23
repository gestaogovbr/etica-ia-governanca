import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { PASSWORD_POLICY_REGEX } from '../../../shared/password-policy';

export class CreateAdminDto {
  @IsString()
  @Length(3, 150)
  name: string;

  @IsString()
  social_number: string;

  @IsString()
  position: string;

  @IsEmail()
  email: string;

  @IsString()
  @Matches(PASSWORD_POLICY_REGEX, { message: 'admin.password_weak' })
  password: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean = true;
}
