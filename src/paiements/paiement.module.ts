import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Paiement } from '../entities/Paiement';
import { Facture } from '../entities/Facture';
import { PaiementService } from './paiement.service';
import { PaiementController } from './paiement.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Paiement, Facture])],
  providers: [PaiementService],
  controllers: [PaiementController],
})
export class PaiementModule {}
