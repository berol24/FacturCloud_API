import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Compte } from '../entities/Compte';
import { Client } from '../entities/Client';
import { CompteService } from './compte.service';
import { CompteController } from './compte.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Compte, Client])],
  providers: [CompteService],
  controllers: [CompteController],
})
export class CompteModule {}
