import { PartialType } from '@nestjs/mapped-types';
import { CreateAdminDto } from './create-admin.dto';
import { IsOptional, IsString, Matches } from 'class-validator';
import { PASSWORD_POLICY_REGEX } from '../../../shared/password-policy';

export class UpdateAdminDto extends PartialType(CreateAdminDto) {
  @IsOptional()
  @IsString()
  @Matches(PASSWORD_POLICY_REGEX, { message: 'admin.password_weak' })
  password?: string;
}
