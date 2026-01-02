import { Controller, Get, Query, UseGuards, Req, UnauthorizedException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

@ApiTags('dashboard')
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
    private readonly jwtService: JwtService
  ) {}

  /**
   * Extrait l'utilisateur du token JWT depuis l'en-tête Authorization
   */
  private extractUserFromToken(req: Request): any {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
      }
      
      const token = authHeader.substring(7);
      const decoded = this.jwtService.decode(token) as any;
      return decoded;
    } catch (error) {
      console.warn('Erreur lors du décodage du token:', error);
      return null;
    }
  }

  @Get()
  @ApiOperation({ summary: 'Get dashboard data (stats + charts + recent invoices)' })
  @ApiResponse({ status: 200, description: 'Dashboard payload filtered by user clients from JWT' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getDashboard(
    @Req() req: Request,
    @Query('clientId') queryClientId?: string,
    @Query('limit') limit?: string,
  ) {
    // Essayer d'abord req.user (si le guard est activé)
    let user: any = (req as any).user;
    
    // Si pas de user via guard, essayer d'extraire du token manuellement
    if (!user) {
      user = this.extractUserFromToken(req);
    }

    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined;

    // Si pas d'utilisateur authentifié, retourner dashboard vide ou pour tous (mode test)
    if (!user) {
      console.log('⚠️ MODE TEST Dashboard: Aucun utilisateur trouvé');
      // Retourner le dashboard pour tous les clients (mode test)
      return this.dashboardService.getDashboardForAllClients({
        recentInvoicesLimit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
      });
    }

    console.log('🔍 [GET /dashboard] Utilisateur décodé du token:', JSON.stringify({
      sub: user.sub,
      email: user.email,
      isSaasAdmin: user.isSaasAdmin,
      clients: user.clients,
    }, null, 2));

    // Si c'est un admin SaaS, retourner le dashboard complet
    if (user.isSaasAdmin) {
      console.log('✅ Admin SaaS: retour dashboard complet');
      return this.dashboardService.getDashboardForAllClients({
        recentInvoicesLimit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
      });
    }

    // Si c'est un user (non-admin), retourner le dashboard de ses clients
    if (user.clients && Array.isArray(user.clients) && user.clients.length > 0) {
      const clientIds = user.clients.map((c: any) => c.clientId || c.id).filter((id: any) => id !== undefined);
      console.log('✅ User avec clients - IDs extraits pour dashboard:', clientIds);
      if (clientIds.length > 0) {
        return this.dashboardService.getDashboardForClientIds(clientIds, {
          recentInvoicesLimit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
        });
      }
    }

    // Si c'est un client (clientId dans le token), retourner uniquement son dashboard
    const clientId = user.clientId || user.sub;
    if (clientId && typeof clientId === 'number') {
      console.log('✅ Client direct avec ID pour dashboard:', clientId);
      return this.dashboardService.getDashboard(clientId, {
        recentInvoicesLimit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
      });
    }

    // Par défaut, retourner un dashboard vide
    console.log('⚠️ Utilisateur sans clients associés, retour dashboard vide');
    return this.dashboardService.getEmptyDashboard();
  }
}
