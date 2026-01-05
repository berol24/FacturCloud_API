import { Injectable, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    // Si erreur ou pas d'utilisateur, logger et lancer une exception HTTP appropriée
    if (err || !user) {
      console.error('❌ [JWT GUARD] Erreur d\'authentification:', err || info);
      console.error('❌ [JWT GUARD] Info:', info?.message || info);
      throw err || new UnauthorizedException('Token invalide ou expiré. Veuillez vous reconnecter.');
    }
    console.log('✅ [JWT GUARD] Utilisateur authentifié:', user?.userId || user?.id || user?.sub);
    return user;
  }
}
