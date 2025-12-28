import {
  Controller,
  Post,
  Body,
  HttpCode,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
  ApiTags,
} from '@nestjs/swagger';
import { LoginDto } from '../dto/login.dto';
import { RefreshDto } from '../dto/refresh.dto';
import { LogoutDto } from '../dto/logout.dto';
import { RegisterDto } from '../dto/register.dto';

@ApiTags('Auth') // ← Affiche le controller dans Swagger
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // ---------------- LOGIN ----------------
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Login user and get tokens' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful, returns access_token and refresh_token',
    schema: {
      example: {
        access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refresh_token: 'dGhpcyBpcyBhIHJlZnJlc2ggdG9rZW4=',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() body: LoginDto) {
    const validated = await this.authService.validateUser(
      body.email,
      body.password,
    );
    if (!validated) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.authService.login(validated);
  }

  // ---------------- REGISTER ----------------
  @Post('register')
  @ApiOperation({ summary: 'Register new user' })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    schema: {
      example: {
        access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        refresh_token: 'dGhpcyBpcyBhIHJlZnJlc2ggdG9rZW4=',
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Email already exists' })
  async register(@Body() body: RegisterDto) {
    return this.authService.register(body);
  }

  // ---------------- REFRESH ----------------
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiBody({ type: RefreshDto })
  @ApiResponse({
    status: 200,
    description: 'New tokens generated',
    schema: {
      example: {
        access_token: 'new_access_token_here',
        refresh_token: 'new_refresh_token_here',
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@Body() body: RefreshDto) {
    if (!body || !body.userId || !body.refreshToken) {
      throw new BadRequestException('userId and refreshToken required');
    }
    return this.authService.refreshTokens(body.userId, body.refreshToken);
  }

  // ---------------- LOGOUT ----------------
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Logout user and revoke refresh token' })
  @ApiBody({ type: LogoutDto })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    schema: { example: { status: 'ok' } },
  })
  @ApiResponse({ status: 400, description: 'userId required' })
  async logout(@Body() body: LogoutDto) {
    if (!body || !body.userId) {
      throw new BadRequestException('userId required');
    }
    await this.authService.removeRefreshToken(body.userId);
    return { status: 'ok' };
  }
}
