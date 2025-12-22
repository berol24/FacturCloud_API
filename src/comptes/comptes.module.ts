import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Compte } from '../entities/Compte';
import { Client } from '../entities/Client';
import { ComptesService } from './comptes.service';
import { ComptesController } from './comptes.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Compte, Client])],
  providers: [ComptesService],
  controllers: [ComptesController],
})
export class ComptesModule {}
