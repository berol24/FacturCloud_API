import { IsString, IsEmail, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateProfileDto {
  @ApiProperty({ example: 'Jean', required: false })
  @IsOptional()
  @IsString()
  @MinLength(2)
  prenom?: string;

  @ApiProperty({ example: 'Dupont', required: false })
  @IsOptional()
  @IsString()
  @MinLength(2)
  nom?: string;
}

export class UpdateEmailDto {
  @ApiProperty({ example: 'nouveau.email@example.com' })
  @IsEmail({}, { message: 'Email invalide' })
  @IsString()
  email: string;
}

export class UpdatePasswordDto {
  @ApiProperty({ example: 'ancienMotDePasse123' })
  @IsString()
  @MinLength(6)
  currentPassword: string;

  @ApiProperty({ example: 'nouveauMotDePasse123' })
  @IsString()
  @MinLength(6)
  newPassword: string;

  @ApiProperty({ example: 'nouveauMotDePasse123' })
  @IsString()
  @MinLength(6)
  confirmPassword: string;
}

