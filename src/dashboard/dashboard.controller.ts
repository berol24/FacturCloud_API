import { Controller, Get, Query, UseGuards, Req, UnauthorizedException } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Request } from 'express';

@ApiTags('dashboard')
@Controller('dashboard')
// @UseGuards(JwtAuthGuard)  // TODO: Réactiver après les tests
// @ApiBearerAuth('JWT-auth')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Get dashboard data (stats + charts + recent invoices) - TEST MODE: pass clientId as query param' })
  @ApiResponse({ status: 200, description: 'Dashboard payload filtered by clientId' })
  @ApiResponse({ status: 400, description: 'clientId is required' })
  async getDashboard(
    @Query('clientId') clientIdParam?: string,
    @Query('limit') limit?: string,
  ) {
    // Mode test : accepter clientId depuis query param
    const clientId = clientIdParam ? Number.parseInt(clientIdParam, 10) : 1; // Default à 1 (Bollore)
    
    if (!Number.isFinite(clientId)) {
      throw new UnauthorizedException('Invalid clientId');
    }

    const parsedLimit = limit ? Number.parseInt(limit, 10) : undefined;
    return this.dashboardService.getDashboard(clientId, {
      recentInvoicesLimit: Number.isFinite(parsedLimit) ? parsedLimit : undefined,
    });
  }
}
