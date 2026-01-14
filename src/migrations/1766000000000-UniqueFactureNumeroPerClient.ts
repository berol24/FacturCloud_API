import { MigrationInterface, QueryRunner } from 'typeorm';

function groupBy<T extends Record<string, any>>(rows: T[], key: keyof T): Record<string, T[]> {
  return rows.reduce((acc, row) => {
    const k = String(row[key]);
    acc[k] = acc[k] || [];
    acc[k].push(row);
    return acc;
  }, {} as Record<string, T[]>);
}

/**
 * Aligne la base avec l'entité `Facture` : unicité de `numero_facture` par client.
 * - Supprime tout index UNIQUE global sur `numero_facture`.
 * - Ajoute un index UNIQUE composite (clientId, numero_facture) si absent.
 */
export class UniqueFactureNumeroPerClient1766000000000 implements MigrationInterface {
  name = 'UniqueFactureNumeroPerClient1766000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const indexes: any[] = await queryRunner.query('SHOW INDEX FROM `Facture`');

    const byKey = groupBy(indexes, 'Key_name');

    // 1) Drop any unique index that is only on numero_facture
    for (const [keyName, rows] of Object.entries(byKey)) {
      const isUnique = rows.length > 0 && Number(rows[0].Non_unique) === 0;
      if (!isUnique) continue;

      const columns = rows
        .sort((a, b) => Number(a.Seq_in_index) - Number(b.Seq_in_index))
        .map((r) => String(r.Column_name));

      if (columns.length === 1 && columns[0] === 'numero_facture') {
        await queryRunner.query(`DROP INDEX \`${keyName}\` ON \`Facture\``);
      }
    }

    // 2) Ensure composite unique exists
    const indexesAfter: any[] = await queryRunner.query('SHOW INDEX FROM `Facture`');
    const byKeyAfter = groupBy(indexesAfter, 'Key_name');

    const hasCompositeUnique = Object.values(byKeyAfter).some((rows) => {
      const isUnique = rows.length > 0 && Number(rows[0].Non_unique) === 0;
      if (!isUnique) return false;

      const columns = rows
        .sort((a, b) => Number(a.Seq_in_index) - Number(b.Seq_in_index))
        .map((r) => String(r.Column_name));

      return columns.length === 2 && columns[0] === 'clientId' && columns[1] === 'numero_facture';
    });

    if (!hasCompositeUnique) {
      await queryRunner.query(
        'CREATE UNIQUE INDEX `UQ_facture_client_numero_facture` ON `Facture` (`clientId`, `numero_facture`)' // MariaDB/MySQL
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Best-effort rollback: drop our composite unique if present, and restore a global unique
    const indexes: any[] = await queryRunner.query('SHOW INDEX FROM `Facture`');
    const byKey = groupBy(indexes, 'Key_name');

    if (byKey['UQ_facture_client_numero_facture']) {
      await queryRunner.query('DROP INDEX `UQ_facture_client_numero_facture` ON `Facture`');
    }

    // Recreate a global unique on numero_facture if missing
    const indexesAfter: any[] = await queryRunner.query('SHOW INDEX FROM `Facture`');
    const byKeyAfter = groupBy(indexesAfter, 'Key_name');

    const hasGlobalUniqueNumero = Object.values(byKeyAfter).some((rows) => {
      const isUnique = rows.length > 0 && Number(rows[0].Non_unique) === 0;
      if (!isUnique) return false;

      const columns = rows
        .sort((a, b) => Number(a.Seq_in_index) - Number(b.Seq_in_index))
        .map((r) => String(r.Column_name));

      return columns.length === 1 && columns[0] === 'numero_facture';
    });

    if (!hasGlobalUniqueNumero) {
      await queryRunner.query('CREATE UNIQUE INDEX `UQ_facture_numero_facture` ON `Facture` (`numero_facture`)');
    }
  }
}
