import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../entities/User';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { jwtConstants } from './constants';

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

  async login(user: any) {
    const payload = { sub: user.id, email: user.email, isSaasAdmin: user.isSaasAdmin, clients: user.clients };
    const access_token = this.jwtService.sign(payload);
    const refresh_token = this.jwtService.sign({ sub: user.id });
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
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user || !user.currentHashedRefreshToken) throw new UnauthorizedException();
    const matches = await bcrypt.compare(refreshToken, user.currentHashedRefreshToken);
    if (!matches) throw new UnauthorizedException();
    // sign new tokens
    const payload = { sub: user.id, email: user.email, isSaasAdmin: user.isSaasAdmin };
    const access_token = this.jwtService.sign(payload);
    const new_refresh_token = this.jwtService.sign({ sub: user.id });
    await this.setRefreshToken(user.id, new_refresh_token);
    return { access_token, refresh_token: new_refresh_token };
  }
}
