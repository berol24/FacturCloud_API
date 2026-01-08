import { IsString, IsEmail, MinLength, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateSubUserDto {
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

  @ApiProperty({ example: 'jean.dupont@example.com', required: false })
  @IsOptional()
  @IsEmail({}, { message: 'Email invalide' })
  email?: string;
}

