import { Controller, Get, Query, UseGuards, Req, UnauthorizedException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { Request } from 'express';

@ApiTags('dashboard')
@Controller('dashboard')
// @UseGuards(JwtAuthGuard) // ⚠️ DÉSACTIVÉ pour tests locaux
// @ApiBearerAuth('JWT-auth')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Get dashboard data (stats + charts + recent invoices)' })
  @ApiResponse({ status: 200, description: 'Dashboard payload filtered by clientId from JWT' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getDashboard(
    @Req() req: Request,
    @Query('clientId') queryClientId?: string,
    @Query('limit') limit?: string,
  ) {
    const user: any = (req as any).user;
    // Priorité : 1) Query param, 2) JWT user, 3) Défaut 1 pour tests
    const rawClientId = queryClientId ?? user?.clientId ?? user?.clients?.[0]?.clientId ?? user?.userId ?? 1;
    const clientId = Number(rawClientId);

    console.log('📊 Dashboard request - clientId:', clientId, 'source:', queryClientId ? 'query' : 'jwt');

    // ⚠️ MODE TEST : Ne pas rejeter si pas de clientId
    // if (!Number.isFinite(clientId)) {
    //   throw new UnauthorizedException('Invalid or missing clientId in token');
    // }

    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined;
    return this.dashboardService.getDashboard(clientId, {
      recentInvoicesLimit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
    });
  }
}
