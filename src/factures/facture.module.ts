import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Facture } from '../entities/Facture';
import { FactureService } from './facture.service';
import { FactureController } from './facture.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Facture])],
  providers: [FactureService],
  controllers: [FactureController],
})
export class FactureModule {}
