import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'change_this_in_env',
    });
  }

  async validate(payload: any) {
    // ✅ Vérifier que c'est un ACCESS_TOKEN et non un REFRESH_TOKEN
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid token type. Expected access token.');
    }
    return { userId: payload.sub, email: payload.email, isSaasAdmin: payload.isSaasAdmin, clients: payload.clients };
  }
}
