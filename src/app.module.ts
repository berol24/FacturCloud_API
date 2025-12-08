import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { dataSourceOptions } from './data-source';
import { ArticleModule } from './articles/article.module';
import { FactureModule } from './factures/facture.module';

@Module({
  imports: [TypeOrmModule.forRoot(dataSourceOptions), ArticleModule, FactureModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
