import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Facture } from '../entities/Facture';
import { Compte } from '../entities/Compte';

type DashboardInvoiceDto = {
  id: number;
  numeroFacture: string;
  compteName: string | null;
  etat: 'brouillon' | 'finalise' | 'publie' | 'annule';
  paidStatus: 'non_paye' | 'partiellement_paye' | 'paye';
  dateEmission: string;
  totalTTC: number;
  totalHT: number;
  totalTVA: number;
  devise: string;
};

type DashboardResponse = {
  stats: {
    draftInvoices: number;
    publishedInvoices: number;
    totalClientsCount: number;
    unpaidInvoices: number;
    monthlyTotal: number;
  };
  recentInvoices: DashboardInvoiceDto[];
  monthlyRevenue: { month: string; revenue: number }[];
  invoiceStateBreakdown: { state: string; count: number; percentage: number }[];
};

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Facture)
    private readonly factureRepo: Repository<Facture>,
    @InjectRepository(Compte)
    private readonly compteRepo: Repository<Compte>,
  ) {}

  /**
   * Dashboard pour un seul client
   */
  async getDashboard(clientId: number, options?: { recentInvoicesLimit?: number }): Promise<DashboardResponse> {
    return this.getDashboardForClientIds([clientId], options);
  }

  /**
   * Dashboard pour plusieurs clients (utilisateur avec plusieurs clients)
   */
  async getDashboardForClientIds(clientIds: number[], options?: { recentInvoicesLimit?: number }): Promise<DashboardResponse> {
    if (clientIds.length === 0) {
      return this.getEmptyDashboard();
    }

    const recentInvoicesLimit = options?.recentInvoicesLimit ?? 5;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    // Stats avec QueryBuilder pour supporter plusieurs clientIds
    const [draftInvoices, publishedInvoices, unpaidInvoices, totalClientsCount] = await Promise.all([
      this.factureRepo.createQueryBuilder('f')
        .leftJoin('f.client', 'c')
        .where('c.id IN (:...clientIds)', { clientIds })
        .andWhere('f.etat = :etat', { etat: 'brouillon' })
        .getCount(),
      this.factureRepo.createQueryBuilder('f')
        .leftJoin('f.client', 'c')
        .where('c.id IN (:...clientIds)', { clientIds })
        .andWhere('f.etat = :etat', { etat: 'publie' })
        .getCount(),
      this.factureRepo.createQueryBuilder('f')
        .leftJoin('f.client', 'c')
        .where('c.id IN (:...clientIds)', { clientIds })
        .andWhere('f.paid_status = :status', { status: 'non_paye' })
        .getCount(),
      this.compteRepo.createQueryBuilder('compte')
        .leftJoin('compte.client', 'c')
        .where('c.id IN (:...clientIds)', { clientIds })
        .getCount(),
    ]);

    const monthlyTotalRow = await this.factureRepo
      .createQueryBuilder('f')
      .select('COALESCE(SUM(f.total_ttc), 0)', 'sum')
      .leftJoin('f.client', 'c')
      .where('c.id IN (:...clientIds)', { clientIds })
      .andWhere('f.date_emission >= :start AND f.date_emission < :end', {
        start: startOfMonth,
        end: startOfNextMonth,
      })
      .getRawOne<{ sum: string | number }>();

    const monthlyTotal = typeof monthlyTotalRow?.sum === 'number'
      ? monthlyTotalRow.sum
      : Number.parseFloat(String(monthlyTotalRow?.sum ?? '0'));

    // Recent invoices
    const recent = await this.factureRepo
      .createQueryBuilder('f')
      .leftJoinAndSelect('f.compte', 'compte')
      .leftJoin('f.client', 'c')
      .where('c.id IN (:...clientIds)', { clientIds })
      .orderBy('f.date_emission', 'DESC')
      .take(recentInvoicesLimit)
      .getMany();

    const recentInvoices: DashboardInvoiceDto[] = recent.map((f) => ({
      id: f.id,
      numeroFacture: f.numero_facture,
      compteName: f.compte?.raison_sociale ?? null,
      etat: f.etat as any,
      paidStatus: f.paid_status as any,
      dateEmission: f.date_emission?.toISOString?.() ?? new Date(f.date_emission).toISOString(),
      totalTTC: Number.parseFloat(String(f.total_ttc ?? '0')),
      totalHT: Number.parseFloat(String(f.total_ht ?? '0')),
      totalTVA: Number.parseFloat(String(f.total_tva ?? '0')),
      devise: f.devise,
    }));

    // Monthly revenue
    const monthlyRows = await this.factureRepo
      .createQueryBuilder('f')
      .select('YEAR(f.date_emission)', 'year')
      .addSelect('MONTH(f.date_emission)', 'month')
      .addSelect('COALESCE(SUM(f.total_ttc), 0)', 'revenue')
      .leftJoin('f.client', 'c')
      .where('c.id IN (:...clientIds)', { clientIds })
      .groupBy('YEAR(f.date_emission)')
      .addGroupBy('MONTH(f.date_emission)')
      .orderBy('YEAR(f.date_emission)', 'ASC')
      .addOrderBy('MONTH(f.date_emission)', 'ASC')
      .getRawMany<{ year: number | string; month: number | string; revenue: string | number }>();

    const monthlyRevenue = monthlyRows.map((row) => {
      const y = Number.parseInt(String(row.year), 10);
      const m = Number.parseInt(String(row.month), 10);
      const revenue = typeof row.revenue === 'number' ? row.revenue : Number.parseFloat(String(row.revenue ?? '0'));
      const date = new Date(y, Math.max(0, m - 1), 1);
      const label = date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      return { month: label, revenue };
    });

    // State breakdown
    const stateRows = await this.factureRepo
      .createQueryBuilder('f')
      .select('f.etat', 'state')
      .addSelect('COUNT(1)', 'count')
      .leftJoin('f.client', 'c')
      .where('c.id IN (:...clientIds)', { clientIds })
      .groupBy('f.etat')
      .getRawMany<{ state: string; count: string | number }>();

    const total = stateRows.reduce((sum, r) => sum + Number.parseInt(String(r.count), 10), 0);
    const invoiceStateBreakdown = stateRows
      .map((r) => {
        const count = Number.parseInt(String(r.count), 10);
        return {
          state: r.state,
          count,
          percentage: total > 0 ? (count / total) * 100 : 0,
        };
      })
      .filter((x) => x.count > 0);

    return {
      stats: {
        draftInvoices,
        publishedInvoices,
        totalClientsCount,
        unpaidInvoices,
        monthlyTotal,
      },
      recentInvoices,
      monthlyRevenue,
      invoiceStateBreakdown,
    };
  }

  /**
   * Dashboard pour tous les clients (admin SaaS ou mode test)
   */
  async getDashboardForAllClients(options?: { recentInvoicesLimit?: number }): Promise<DashboardResponse> {
    const recentInvoicesLimit = options?.recentInvoicesLimit ?? 5;

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [draftInvoices, publishedInvoices, unpaidInvoices, totalClientsCount] = await Promise.all([
      this.factureRepo.count({ where: { etat: 'brouillon' as any } }),
      this.factureRepo.count({ where: { etat: 'publie' as any } }),
      this.factureRepo.count({ where: { paid_status: 'non_paye' as any } }),
      this.compteRepo.count(),
    ]);

    const monthlyTotalRow = await this.factureRepo
      .createQueryBuilder('f')
      .select('COALESCE(SUM(f.total_ttc), 0)', 'sum')
      .andWhere('f.date_emission >= :start AND f.date_emission < :end', {
        start: startOfMonth,
        end: startOfNextMonth,
      })
      .getRawOne<{ sum: string | number }>();

    const monthlyTotal = typeof monthlyTotalRow?.sum === 'number'
      ? monthlyTotalRow.sum
      : Number.parseFloat(String(monthlyTotalRow?.sum ?? '0'));

    const recent = await this.factureRepo.find({
      relations: ['compte'],
      order: { date_emission: 'DESC' as any },
      take: recentInvoicesLimit,
    });

    const recentInvoices: DashboardInvoiceDto[] = recent.map((f) => ({
      id: f.id,
      numeroFacture: f.numero_facture,
      compteName: f.compte?.raison_sociale ?? null,
      etat: f.etat as any,
      paidStatus: f.paid_status as any,
      dateEmission: f.date_emission?.toISOString?.() ?? new Date(f.date_emission).toISOString(),
      totalTTC: Number.parseFloat(String(f.total_ttc ?? '0')),
      totalHT: Number.parseFloat(String(f.total_ht ?? '0')),
      totalTVA: Number.parseFloat(String(f.total_tva ?? '0')),
      devise: f.devise,
    }));

    const monthlyRows = await this.factureRepo
      .createQueryBuilder('f')
      .select('YEAR(f.date_emission)', 'year')
      .addSelect('MONTH(f.date_emission)', 'month')
      .addSelect('COALESCE(SUM(f.total_ttc), 0)', 'revenue')
      .groupBy('YEAR(f.date_emission)')
      .addGroupBy('MONTH(f.date_emission)')
      .orderBy('YEAR(f.date_emission)', 'ASC')
      .addOrderBy('MONTH(f.date_emission)', 'ASC')
      .getRawMany<{ year: number | string; month: number | string; revenue: string | number }>();

    const monthlyRevenue = monthlyRows.map((row) => {
      const y = Number.parseInt(String(row.year), 10);
      const m = Number.parseInt(String(row.month), 10);
      const revenue = typeof row.revenue === 'number' ? row.revenue : Number.parseFloat(String(row.revenue ?? '0'));
      const date = new Date(y, Math.max(0, m - 1), 1);
      const label = date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      return { month: label, revenue };
    });

    const stateRows = await this.factureRepo
      .createQueryBuilder('f')
      .select('f.etat', 'state')
      .addSelect('COUNT(1)', 'count')
      .groupBy('f.etat')
      .getRawMany<{ state: string; count: string | number }>();

    const total = stateRows.reduce((sum, r) => sum + Number.parseInt(String(r.count), 10), 0);
    const invoiceStateBreakdown = stateRows
      .map((r) => {
        const count = Number.parseInt(String(r.count), 10);
        return {
          state: r.state,
          count,
          percentage: total > 0 ? (count / total) * 100 : 0,
        };
      })
      .filter((x) => x.count > 0);

    return {
      stats: {
        draftInvoices,
        publishedInvoices,
        totalClientsCount,
        unpaidInvoices,
        monthlyTotal,
      },
      recentInvoices,
      monthlyRevenue,
      invoiceStateBreakdown,
    };
  }

  /**
   * Dashboard vide (utilisateur sans clients)
   */
  getEmptyDashboard(): DashboardResponse {
    return {
      stats: {
        draftInvoices: 0,
        publishedInvoices: 0,
        totalClientsCount: 0,
        unpaidInvoices: 0,
        monthlyTotal: 0,
      },
      recentInvoices: [],
      monthlyRevenue: [],
      invoiceStateBreakdown: [],
    };
  }
}
