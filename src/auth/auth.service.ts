import { Injectable, UnauthorizedException, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../entities/User';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { SignOptions } from 'jsonwebtoken';
import { jwtConstants } from './constants';
import { RegisterDto } from '../dto/register.dto';
import { UpdateProfileDto, UpdateEmailDto, UpdatePasswordDto } from '../dto/update-profile.dto';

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
      // build client claims avec noms pour un affichage immédiat côté frontend
      const clients = (user.clientUsers || []).map(cu => ({
        clientId: cu.client?.id,
        role: cu.role,
        nom: cu.client?.nom,
        raison_sociale: cu.client?.raison_sociale,
      }));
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
    
    // ✅ Construire les claims clients (avec noms pour le frontend)
    const clients = (user.clientUsers || []).map(cu => ({
      clientId: cu.client?.id,
      role: cu.role,
      nom: cu.client?.nom,
      raison_sociale: cu.client?.raison_sociale,
    }));
    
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

  /**
   * Récupérer le profil de l'utilisateur connecté
   */
  async getProfile(userId: number) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['clientUsers', 'clientUsers.client']
    });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Construire les clients avec leurs rôles
    const clients = (user.clientUsers || []).map(cu => ({
      id: cu.client?.id,
      nom: cu.client?.nom,
      role: cu.role
    }));

    return {
      id: user.id,
      prenom: user.prenom,
      nom: user.nom,
      email: user.email,
      actif: user.actif,
      isSaasAdmin: user.isSaasAdmin,
      clients: clients,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };
  }

  /**
   * Mettre à jour le profil de l'utilisateur (sans email)
   */
  async updateProfile(userId: number, updateProfileDto: UpdateProfileDto) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Mettre à jour uniquement les champs fournis
    if (updateProfileDto.prenom !== undefined) {
      user.prenom = updateProfileDto.prenom;
    }
    if (updateProfileDto.nom !== undefined) {
      user.nom = updateProfileDto.nom;
    }

    await this.usersRepository.save(user);

    return {
      id: user.id,
      prenom: user.prenom,
      nom: user.nom,
      email: user.email,
      message: 'Profil mis à jour avec succès'
    };
  }

  /**
   * Mettre à jour l'email (uniquement pour les admins)
   */
  async updateEmail(userId: number, updateEmailDto: UpdateEmailDto) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['clientUsers']
    });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Vérifier que l'utilisateur est admin (au moins dans une entreprise)
    const isAdmin = user.clientUsers?.some(cu => cu.role === 'Admin') || user.isSaasAdmin;
    if (!isAdmin) {
      throw new UnauthorizedException('Seuls les administrateurs peuvent modifier leur email');
    }

    // Vérifier que le nouvel email n'est pas déjà utilisé
    const existingUser = await this.usersRepository.findOne({
      where: { email: updateEmailDto.email }
    });

    if (existingUser && existingUser.id !== userId) {
      throw new ConflictException('Cet email est déjà utilisé par un autre utilisateur');
    }

    // Mettre à jour l'email
    user.email = updateEmailDto.email;
    await this.usersRepository.save(user);

    return {
      id: user.id,
      email: user.email,
      message: 'Email mis à jour avec succès'
    };
  }

  /**
   * Changer le mot de passe de l'utilisateur
   */
  async changePassword(userId: number, updatePasswordDto: UpdatePasswordDto) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('Utilisateur non trouvé');
    }

    // Vérifier que le mot de passe actuel est correct
    const isCurrentPasswordValid = await bcrypt.compare(
      updatePasswordDto.currentPassword,
      user.passwordHash
    );

    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Le mot de passe actuel est incorrect');
    }

    // Vérifier que les nouveaux mots de passe correspondent
    if (updatePasswordDto.newPassword !== updatePasswordDto.confirmPassword) {
      throw new BadRequestException('Les nouveaux mots de passe ne correspondent pas');
    }

    // Vérifier que le nouveau mot de passe est différent de l'ancien
    const isSamePassword = await bcrypt.compare(
      updatePasswordDto.newPassword,
      user.passwordHash
    );

    if (isSamePassword) {
      throw new BadRequestException('Le nouveau mot de passe doit être différent de l\'ancien');
    }

    // Hasher et sauvegarder le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(updatePasswordDto.newPassword, 10);
    user.passwordHash = hashedPassword;
    await this.usersRepository.save(user);

    return {
      message: 'Mot de passe modifié avec succès'
    };
  }
}
