import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { FactureService } from './facture.service';
import { FactureController } from './facture.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Facture, Client, Compte])],
  providers: [FactureService],
  controllers: [FactureController],
})
export class FactureModule {}
