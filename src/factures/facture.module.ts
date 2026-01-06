import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Facture } from '../entities/Facture';
import { Client } from '../entities/Client';
import { Compte } from '../entities/Compte';
import { FactureArticle } from '../entities/FactureArticle';
import { Article } from '../entities/Article';
import { EventLog } from '../entities/EventLog';
import { FacturXMeta } from '../entities/FacturXMeta';
import { Conditions } from '../entities/Conditions';
import { Paiement } from '../entities/Paiement';
import { User } from '../entities/User';
import { PDF } from '../entities/PDF';
import { FactureService } from './facture.service';
import { FactureController } from './facture.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Facture, 
      Client, 
      Compte, 
      FactureArticle,
      Article,
      EventLog,
      FacturXMeta,
      Conditions,
      Paiement,
      User,
      PDF
    ]),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'change_this_in_env',
    }),
  ],
  providers: [FactureService],
  controllers: [FactureController],
})
export class FactureModule {}
