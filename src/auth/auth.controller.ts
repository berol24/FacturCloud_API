import { Controller, Post, Body, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    const validated = await this.authService.validateUser(body.email, body.password);
    if (!validated) {
      return { statusCode: 401, message: 'Invalid credentials' };
    }
    return this.authService.login(validated);
  }

  @Post('refresh')
  async refresh(@Body() body: { userId: number; refreshToken: string }) {
    if (!body || !body.userId || !body.refreshToken) {
      return { statusCode: 400, message: 'userId and refreshToken required' };
    }
    return this.authService.refreshTokens(body.userId, body.refreshToken);
  }

  @Post('logout')
  async logout(@Body() body: { userId: number }) {
    if (!body || !body.userId) return { statusCode: 400, message: 'userId required' };
    await this.authService.removeRefreshToken(body.userId);
    return { status: 'ok' };
  }
}
