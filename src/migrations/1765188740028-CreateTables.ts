import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTables1765188740028 implements MigrationInterface {
    name = 'CreateTables1765188740028'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`ContactCompte\` (\`id\` int NOT NULL AUTO_INCREMENT, \`nom\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, \`telephone\` varchar(50) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`compteId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`Compte\` (\`id\` int NOT NULL AUTO_INCREMENT, \`destinataire_facture\` varchar(255) NOT NULL, \`siret\` varchar(14) NOT NULL, \`raison_sociale\` varchar(255) NOT NULL, \`adresse_ligne1\` varchar(255) NOT NULL, \`adresse_ligne2\` varchar(255) NULL, \`code_postal\` varchar(20) NOT NULL, \`ville\` varchar(100) NOT NULL, \`pays\` varchar(100) NOT NULL, \`commentaire\` text NULL, \`actif\` tinyint NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`clientId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`Paiement\` (\`id\` int NOT NULL AUTO_INCREMENT, \`date\` datetime NOT NULL, \`moyen\` enum ('cheque', 'virement', 'carte', 'autre') NOT NULL, \`montant\` decimal(12,2) NOT NULL, \`reference\` varchar(100) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`factureId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`PDF\` (\`id\` int NOT NULL AUTO_INCREMENT, \`chemin_fichier\` varchar(255) NOT NULL, \`hash_sha256\` varchar(64) NOT NULL, \`version\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`factureId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`FacturXMeta\` (\`id\` int NOT NULL AUTO_INCREMENT, \`profil\` enum ('BASIC', 'EN16931') NOT NULL, \`json\` text NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`factureId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`Conditions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`description\` text NOT NULL, \`factureId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`Facture\` (\`id\` int NOT NULL AUTO_INCREMENT, \`numero_facture\` varchar(50) NOT NULL, \`type\` enum ('avoir', 'facture') NOT NULL, \`etat\` enum ('brouillon', 'finalise', 'publie', 'annule') NOT NULL, \`moyen_paiement\` enum ('cheque', 'virement', 'carte', 'autre') NOT NULL, \`date_emission\` datetime NOT NULL, \`publish_date\` datetime NULL, \`paid_status\` enum ('non_paye', 'partiellement_paye', 'paye') NOT NULL, \`paid_date\` datetime NULL, \`total_ht\` decimal(12,2) NOT NULL, \`total_tva\` decimal(12,2) NOT NULL, \`total_ttc\` decimal(12,2) NOT NULL, \`devise\` varchar(10) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`clientId\` int NULL, \`compteId\` int NULL, UNIQUE INDEX \`IDX_797a933ba5338b4db59898f619\` (\`numero_facture\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`FactureArticle\` (\`id\` int NOT NULL AUTO_INCREMENT, \`description\` text NOT NULL, \`quantite\` decimal(12,3) NOT NULL, \`prix_unitaire\` decimal(10,2) NOT NULL, \`tva\` decimal(5,2) NOT NULL, \`total_ligne_ht\` decimal(12,2) NOT NULL, \`total_ligne_tva\` decimal(12,2) NOT NULL, \`total_ligne_ttc\` decimal(12,2) NOT NULL, \`factureId\` int NULL, \`articleId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`Article\` (\`id\` int NOT NULL AUTO_INCREMENT, \`nom\` varchar(255) NOT NULL, \`code\` varchar(50) NOT NULL, \`unite\` enum ('unite', 'heure', 'kg', 'lot', 'service') NOT NULL, \`prix_unitaire\` decimal(10,2) NOT NULL, \`tva\` decimal(5,2) NOT NULL, \`actif\` tinyint NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`clientId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`HistoriqueArticle\` (\`id\` int NOT NULL AUTO_INCREMENT, \`description\` text NOT NULL, \`date\` datetime NOT NULL, \`articleId\` int NULL, \`userId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`EventLog\` (\`id\` int NOT NULL AUTO_INCREMENT, \`entity_type\` enum ('Facture', 'Article', 'Compte', 'PDF', 'Paiement') NOT NULL, \`entity_id\` int NOT NULL, \`action\` enum ('create', 'update', 'finalize', 'publish', 'cancel', 'download', 'pay') NOT NULL, \`details\` text NULL, \`timestamp\` datetime NOT NULL, \`clientId\` int NULL, \`userId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`User\` (\`id\` int NOT NULL AUTO_INCREMENT, \`prenom\` varchar(255) NOT NULL, \`nom\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, \`password_hash\` varchar(255) NOT NULL, \`actif\` tinyint NOT NULL DEFAULT 1, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_4a257d2c9837248d70640b3e36\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`ClientUser\` (\`id\` int NOT NULL AUTO_INCREMENT, \`role\` enum ('Admin', 'Utilisateur') NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`clientId\` int NULL, \`userId\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`Client\` (\`id\` int NOT NULL AUTO_INCREMENT, \`nom\` varchar(255) NOT NULL, \`email\` varchar(255) NOT NULL, \`editeur_facture\` tinyint NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_52a680558a223b6d56df62bbac\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`ContactCompte\` ADD CONSTRAINT \`FK_6641f508e9c4da7f61331b94ed2\` FOREIGN KEY (\`compteId\`) REFERENCES \`Compte\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`Compte\` ADD CONSTRAINT \`FK_0c097da858825bf5bdcc2b199b0\` FOREIGN KEY (\`clientId\`) REFERENCES \`Client\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`Paiement\` ADD CONSTRAINT \`FK_295fba581cf226c67274ead4e2f\` FOREIGN KEY (\`factureId\`) REFERENCES \`Facture\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`PDF\` ADD CONSTRAINT \`FK_58fab1d3d3c536cbd92fbd38476\` FOREIGN KEY (\`factureId\`) REFERENCES \`Facture\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`FacturXMeta\` ADD CONSTRAINT \`FK_d8603e78f59ee140517d5a4ce45\` FOREIGN KEY (\`factureId\`) REFERENCES \`Facture\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`Conditions\` ADD CONSTRAINT \`FK_db786da17ca34c92c437b8585cb\` FOREIGN KEY (\`factureId\`) REFERENCES \`Facture\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`Facture\` ADD CONSTRAINT \`FK_7a2c1886f3bd2f38337e78f680b\` FOREIGN KEY (\`clientId\`) REFERENCES \`Client\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`Facture\` ADD CONSTRAINT \`FK_aca031a31898905a8e9f5eece77\` FOREIGN KEY (\`compteId\`) REFERENCES \`Compte\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`FactureArticle\` ADD CONSTRAINT \`FK_689c8aa9eaebc0c21ee873a61e7\` FOREIGN KEY (\`factureId\`) REFERENCES \`Facture\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`FactureArticle\` ADD CONSTRAINT \`FK_aec0f0801be35396352771211c1\` FOREIGN KEY (\`articleId\`) REFERENCES \`Article\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`Article\` ADD CONSTRAINT \`FK_0b4310121d8095ffb2f17e33314\` FOREIGN KEY (\`clientId\`) REFERENCES \`Client\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`HistoriqueArticle\` ADD CONSTRAINT \`FK_d13647bf560ea03e71d68b4e8d8\` FOREIGN KEY (\`articleId\`) REFERENCES \`Article\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`HistoriqueArticle\` ADD CONSTRAINT \`FK_d095200b2817139c103ee4b302b\` FOREIGN KEY (\`userId\`) REFERENCES \`User\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`EventLog\` ADD CONSTRAINT \`FK_103a97ed0c0812bc58aa824dbcb\` FOREIGN KEY (\`clientId\`) REFERENCES \`Client\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`EventLog\` ADD CONSTRAINT \`FK_2d99fae6499dfe2ef956fc714fa\` FOREIGN KEY (\`userId\`) REFERENCES \`User\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`ClientUser\` ADD CONSTRAINT \`FK_1dcfb48b15415d4fdfbffb01622\` FOREIGN KEY (\`clientId\`) REFERENCES \`Client\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`ClientUser\` ADD CONSTRAINT \`FK_8121b50d2ed19bd6c9b3ea22ad3\` FOREIGN KEY (\`userId\`) REFERENCES \`User\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`ClientUser\` DROP FOREIGN KEY \`FK_8121b50d2ed19bd6c9b3ea22ad3\``);
        await queryRunner.query(`ALTER TABLE \`ClientUser\` DROP FOREIGN KEY \`FK_1dcfb48b15415d4fdfbffb01622\``);
        await queryRunner.query(`ALTER TABLE \`EventLog\` DROP FOREIGN KEY \`FK_2d99fae6499dfe2ef956fc714fa\``);
        await queryRunner.query(`ALTER TABLE \`EventLog\` DROP FOREIGN KEY \`FK_103a97ed0c0812bc58aa824dbcb\``);
        await queryRunner.query(`ALTER TABLE \`HistoriqueArticle\` DROP FOREIGN KEY \`FK_d095200b2817139c103ee4b302b\``);
        await queryRunner.query(`ALTER TABLE \`HistoriqueArticle\` DROP FOREIGN KEY \`FK_d13647bf560ea03e71d68b4e8d8\``);
        await queryRunner.query(`ALTER TABLE \`Article\` DROP FOREIGN KEY \`FK_0b4310121d8095ffb2f17e33314\``);
        await queryRunner.query(`ALTER TABLE \`FactureArticle\` DROP FOREIGN KEY \`FK_aec0f0801be35396352771211c1\``);
        await queryRunner.query(`ALTER TABLE \`FactureArticle\` DROP FOREIGN KEY \`FK_689c8aa9eaebc0c21ee873a61e7\``);
        await queryRunner.query(`ALTER TABLE \`Facture\` DROP FOREIGN KEY \`FK_aca031a31898905a8e9f5eece77\``);
        await queryRunner.query(`ALTER TABLE \`Facture\` DROP FOREIGN KEY \`FK_7a2c1886f3bd2f38337e78f680b\``);
        await queryRunner.query(`ALTER TABLE \`Conditions\` DROP FOREIGN KEY \`FK_db786da17ca34c92c437b8585cb\``);
        await queryRunner.query(`ALTER TABLE \`FacturXMeta\` DROP FOREIGN KEY \`FK_d8603e78f59ee140517d5a4ce45\``);
        await queryRunner.query(`ALTER TABLE \`PDF\` DROP FOREIGN KEY \`FK_58fab1d3d3c536cbd92fbd38476\``);
        await queryRunner.query(`ALTER TABLE \`Paiement\` DROP FOREIGN KEY \`FK_295fba581cf226c67274ead4e2f\``);
        await queryRunner.query(`ALTER TABLE \`Compte\` DROP FOREIGN KEY \`FK_0c097da858825bf5bdcc2b199b0\``);
        await queryRunner.query(`ALTER TABLE \`ContactCompte\` DROP FOREIGN KEY \`FK_6641f508e9c4da7f61331b94ed2\``);
        await queryRunner.query(`DROP INDEX \`IDX_52a680558a223b6d56df62bbac\` ON \`Client\``);
        await queryRunner.query(`DROP TABLE \`Client\``);
        await queryRunner.query(`DROP TABLE \`ClientUser\``);
        await queryRunner.query(`DROP INDEX \`IDX_4a257d2c9837248d70640b3e36\` ON \`User\``);
        await queryRunner.query(`DROP TABLE \`User\``);
        await queryRunner.query(`DROP TABLE \`EventLog\``);
        await queryRunner.query(`DROP TABLE \`HistoriqueArticle\``);
        await queryRunner.query(`DROP TABLE \`Article\``);
        await queryRunner.query(`DROP TABLE \`FactureArticle\``);
        await queryRunner.query(`DROP INDEX \`IDX_797a933ba5338b4db59898f619\` ON \`Facture\``);
        await queryRunner.query(`DROP TABLE \`Facture\``);
        await queryRunner.query(`DROP TABLE \`Conditions\``);
        await queryRunner.query(`DROP TABLE \`FacturXMeta\``);
        await queryRunner.query(`DROP TABLE \`PDF\``);
        await queryRunner.query(`DROP TABLE \`Paiement\``);
        await queryRunner.query(`DROP TABLE \`Compte\``);
        await queryRunner.query(`DROP TABLE \`ContactCompte\``);
    }

}
