import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../entities/User';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { SignOptions } from 'jsonwebtoken';
import { jwtConstants } from './constants';
import { RegisterDto } from '../dto/register.dto'

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string) {
    const user = await this.usersRepository.findOne({
      where: { email },
      relations: ['clientUsers', 'clientUsers.client'],
    });
    if (!user) return null;
    const matches = await bcrypt.compare(pass, user.passwordHash);
    if (matches) {
      // build client claims
      const clients = (user.clientUsers || []).map(cu => ({ clientId: cu.client?.id, role: cu.role }));
      return { id: user.id, email: user.email, isSaasAdmin: user.isSaasAdmin, clients };
    }
    return null;
  }


  // Inscription d'un nouvel utilisateur
  async register(registerDto: RegisterDto) {
    const existingUser = await this.usersRepository.findOne({ where: { email: registerDto.email } });
    if (existingUser) {
      throw new BadRequestException('Email already exists');
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);
    const user = this.usersRepository.create({
      ...registerDto,
      passwordHash,
      actif: true, // Actif par défaut
    });

    await this.usersRepository.save(user);
    
    // On connecte l'utilisateur directement après l'inscription
    return this.login(user);
  }

  async login(user: any) {
    // ✅ Access token avec type 'access' et durée courte
    const accessPayload = { 
      sub: user.id, 
      email: user.email, 
      isSaasAdmin: user.isSaasAdmin, 
      clients: user.clients,
      type: 'access' // ✅ Marqueur du type de token
    };
    const access_token = this.jwtService.sign(accessPayload, {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m'
    } as any);
    
    // ✅ Refresh token avec type 'refresh' et durée longue
    const refreshPayload = { 
      sub: user.id,
      type: 'refresh' // ✅ Marqueur du type de token
    };
    const refresh_token = this.jwtService.sign(refreshPayload, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d'
    } as any);
    
    // store hashed refresh token
    await this.setRefreshToken(user.id, refresh_token);
    return { access_token, refresh_token };
  }

  async setRefreshToken(userId: number, refreshToken: string) {
    const hashed = await bcrypt.hash(refreshToken, 10);
    await this.usersRepository.update(userId, { currentHashedRefreshToken: hashed });
  }

  async removeRefreshToken(userId: number) {
    await this.usersRepository.update(userId, { currentHashedRefreshToken: null });
  }

  async refreshTokens(userId: number, refreshToken: string) {
    // ✅ Charger l'utilisateur avec ses relations clientUsers
    const user = await this.usersRepository.findOne({ 
      where: { id: userId },
      relations: ['clientUsers', 'clientUsers.client']
    });
    if (!user || !user.currentHashedRefreshToken) throw new UnauthorizedException();
    const matches = await bcrypt.compare(refreshToken, user.currentHashedRefreshToken);
    if (!matches) throw new UnauthorizedException();
    
    // ✅ Construire les claims clients
    const clients = (user.clientUsers || []).map(cu => ({ clientId: cu.client?.id, role: cu.role }));
    
    // ✅ Créer un nouveau access token avec type 'access' et durée courte
    const accessPayload = { 
      sub: user.id, 
      email: user.email, 
      isSaasAdmin: user.isSaasAdmin,
      clients: clients, // ✅ Inclure les clients dans le token
      type: 'access' // ✅ Marqueur du type de token
    };
    const access_token = this.jwtService.sign(accessPayload, {
      expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m'
    } as any);
    
    // ✅ Créer un nouveau refresh token avec type 'refresh' et durée longue
    const refreshPayload = {
      sub: user.id,
      type: 'refresh' // ✅ Marqueur du type de token
    };
    const new_refresh_token = this.jwtService.sign(refreshPayload, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d'
    } as any);
    
    await this.setRefreshToken(user.id, new_refresh_token);
    return { access_token, refresh_token: new_refresh_token };
  }
}
