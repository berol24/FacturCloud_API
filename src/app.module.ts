import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source';
import { ArticleModule } from './articles/article.module';
import { FactureModule } from './factures/facture.module';
import { PaiementModule } from './paiements/paiement.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [TypeOrmModule.forRoot(dataSourceOptions), ArticleModule, FactureModule, PaiementModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
