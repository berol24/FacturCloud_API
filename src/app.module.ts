import { Logger, Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ArticleModule } from './articles/article.module';
import { FactureModule } from './factures/facture.module';
import { PaiementModule } from './paiements/paiement.module';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ComptesModule } from './comptes/comptes.module';
import { ClientModule } from './clients/client.module';
import { APP_ENTITIES } from './app.entities';

const SHOULD_SYNC =
  process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test';
Logger.log(
  `Database schema synchronization is ${SHOULD_SYNC ? 'ENABLED' : 'DISABLED'}`,
);

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mariadb',
      host: process.env.DB_HOST || 'dbms',
      username: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'rootpassword',
      database: process.env.DB_DATABASE || 'my_invoice',
      entities: APP_ENTITIES,
      synchronize: false,
    }),
    ArticleModule,
    FactureModule,
    PaiementModule,
    AuthModule,
    DashboardModule,
    ComptesModule,
    ClientModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}