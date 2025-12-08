import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMissingUserColumns1765203060337 implements MigrationInterface {
    name = 'AddMissingUserColumns1765203060337'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check and add is_saas_admin column if it doesn't exist
        await queryRunner.query(`
            ALTER TABLE \`User\` 
            ADD COLUMN IF NOT EXISTS \`is_saas_admin\` tinyint NOT NULL DEFAULT 0
        `);

        // Check and add current_hashed_refresh_token column if it doesn't exist
        await queryRunner.query(`
            ALTER TABLE \`User\` 
            ADD COLUMN IF NOT EXISTS \`current_hashed_refresh_token\` varchar(255) NULL
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`User\` DROP COLUMN IF EXISTS \`current_hashed_refresh_token\``);
        await queryRunner.query(`ALTER TABLE \`User\` DROP COLUMN IF EXISTS \`is_saas_admin\``);
    }
}
