import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Facture } from '../entities/Facture';
import { Compte } from '../entities/Compte';

@Module({
  imports: [TypeOrmModule.forFeature([Facture, Compte])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
