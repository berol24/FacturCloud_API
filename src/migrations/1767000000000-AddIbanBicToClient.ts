import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIbanBicToClient1767000000000 implements MigrationInterface {
    name = 'AddIbanBicToClient1767000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Ajouter les colonnes IBAN et BIC à la table Client
        await queryRunner.query(`
            ALTER TABLE \`Client\` 
            ADD COLUMN \`iban\` VARCHAR(34) NULL COMMENT 'IBAN du client pour les paiements',
            ADD COLUMN \`bic\` VARCHAR(11) NULL COMMENT 'BIC (SWIFT) du client pour les paiements'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Supprimer les colonnes IBAN et BIC
        await queryRunner.query(`
            ALTER TABLE \`Client\` 
            DROP COLUMN \`iban\`,
            DROP COLUMN \`bic\`
        `);
    }
}
