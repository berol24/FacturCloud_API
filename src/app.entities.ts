import { EntitySchema, MixedList } from 'typeorm';
import { Facture } from './entities/Facture';
import { FactureArticle } from './entities/FactureArticle';
import { Article } from './entities/Article';
import { Client } from './entities/Client';
import { Compte } from './entities/Compte';
import { Paiement } from './entities/Paiement';
import { User } from './entities/User';
import { ClientUser } from './entities/ClientUser';
import { ContactCompte } from './entities/ContactCompte';
import { Conditions } from './entities/Conditions';
import { FacturXMeta } from './entities/FacturXMeta';
import { PDF } from './entities/PDF';
import { HistoriqueArticle } from './entities/HistoriqueArticle';
import { EventLog } from './entities/EventLog';

export const APP_ENTITIES: MixedList<string | Function | EntitySchema<any>> = [
  Facture,
  FactureArticle,
  Article,
  Client,
  Compte,
  Paiement,
  User,
  ClientUser,
  ContactCompte,
  Conditions,
  FacturXMeta,
  PDF,
  HistoriqueArticle,
  EventLog,
];
