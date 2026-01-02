import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Facture } from '../entities/Facture';
import { Compte } from '../entities/Compte';

@Module({
  imports: [
    TypeOrmModule.forFeature([Facture, Compte]),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'super-secret-key-change-in-production',
      signOptions: { expiresIn: '15m' },
    }),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
