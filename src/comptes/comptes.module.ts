import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Compte } from '../entities/Compte';
import { Client } from '../entities/Client';
import { ContactCompte } from '../entities/ContactCompte';
import { Facture } from '../entities/Facture';
import { ComptesService } from './comptes.service';
import { ComptesController } from './comptes.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Compte, Client, ContactCompte, Facture])],
  providers: [ComptesService],
  controllers: [ComptesController],
})
export class ComptesModule {}
