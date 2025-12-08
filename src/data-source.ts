import { DataSource, DataSourceOptions } from 'typeorm';
import { Client } from './entities/Client';
import { User } from './entities/User';
import { ClientUser } from './entities/ClientUser';
import { Compte } from './entities/Compte';
import { ContactCompte } from './entities/ContactCompte';
import { Article } from './entities/Article';
import { Facture } from './entities/Facture';
import { FactureArticle } from './entities/FactureArticle';
import { HistoriqueArticle } from './entities/HistoriqueArticle';
import { Paiement } from './entities/Paiement';
import { PDF } from './entities/PDF';
import { FacturXMeta } from './entities/FacturXMeta';
import { EventLog } from './entities/EventLog';
import { Conditions } from './entities/Conditions';
import * as dotenv from 'dotenv';

if (process.env.NODE_ENV !== 'production') {
  dotenv.config();
}

export const dataSourceOptions: DataSourceOptions = {
  type: 'mariadb',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production',
  entities: [
    Client,
    User,
    ClientUser,
    Compte,
    ContactCompte,
    Article,
    Facture,
    FactureArticle,
    HistoriqueArticle,
    Paiement,
    PDF,
    FacturXMeta,
    EventLog,
    Conditions,
  ],
  migrations: ['dist/migrations/*.js'],
};

export const AppDataSource = new DataSource(dataSourceOptions);
