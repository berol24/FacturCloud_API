import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { FactureArticle } from '../entities/FactureArticle';
import { FactureService } from './facture.service';
import { FactureController } from './facture.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Facture, Client, Compte, FactureArticle]),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'change_this_in_env',
    }),
  ],
  providers: [FactureService],
  controllers: [FactureController],
})
export class FactureModule {}
