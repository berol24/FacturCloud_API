import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeFactureNumeroNullable1765309999999 implements MigrationInterface {
  name = 'MakeFactureNumeroNullable1765309999999';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`Facture\` MODIFY \`numero_facture\` varchar(50) NULL`);
    await queryRunner.query(`ALTER TABLE \`Facture\` MODIFY \`date_emission\` datetime NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`Facture\` MODIFY \`date_emission\` datetime NOT NULL`);
    await queryRunner.query(`ALTER TABLE \`Facture\` MODIFY \`numero_facture\` varchar(50) NOT NULL`);
  }
}
