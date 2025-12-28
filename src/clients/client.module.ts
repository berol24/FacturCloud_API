import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientService } from './client.service';
import { ClientController } from './client.controller';
import { Client } from '../entities/Client';
import { User } from '../entities/User';
import { ClientUser } from '../entities/ClientUser';

@Module({
  imports: [
    TypeOrmModule.forFeature([Client, User, ClientUser])
  ],
  providers: [ClientService],
  controllers: [ClientController],
  exports: [ClientService],
})
export class ClientModule {}