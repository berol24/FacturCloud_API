import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConsoleLogger, ValidationPipe, BadRequestException } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { LogoutDto } from './dto/logout.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { CreateFactureDto } from './dto/create-facture.dto';
import { requestLogMiddleware } from './utils/requestLog.middleware';
import * as dotenv from 'dotenv';

// Charger les variables d'environnement depuis le fichier .env
dotenv.config();

async function bootstrap() {
  // Création de l'application Nest
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger('MyInvoice'),
  });

  // Enable CORS for Angular frontend
  app.enableCors({
    origin: [
      'http://localhost:4200',
      'https://app.groupe10.glassworks-playground.fr'
    ],
    credentials: true,
  });

  // Middleware pour logger chaque requête
  app.use(requestLogMiddleware());

  // Validation globale des DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,             // supprime les propriétés non présentes dans le DTO
      forbidNonWhitelisted: true,  // renvoie une erreur si des propriétés non autorisées sont présentes
      transform: true,             // transforme les types automatiquement (ex: string → number)
      transformOptions: {
        enableImplicitConversion: true, // Permet la conversion automatique des types
      },
      stopAtFirstError: false,    // Retourne toutes les erreurs de validation
      exceptionFactory: (errors) => {
        // Formater les erreurs de validation pour retourner 400 au lieu de 500
        const messages = errors.map(error => {
          const constraints = error.constraints || {};
          return Object.values(constraints).join(', ');
        });
        return new BadRequestException({
          statusCode: 400,
          message: 'Validation failed',
          errors: messages,
        });
      },
    }),
  );

  // Swagger / OpenAPI setup
  const config = new DocumentBuilder()
    .setTitle('My Invoice API')
    .setDescription('API pour gérer factures, articles et utilisateurs')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT token',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config, {
    extraModels: [LoginDto, RefreshDto, LogoutDto, CreateArticleDto, CreateFactureDto],
  });
  SwaggerModule.setup('docs', app, document);

  // Démarrage du serveur
  await app.listen(process.env.PORT ?? 3000);
  console.log(`🚀 Server running on http://localhost:${process.env.PORT ?? 3000}`);
}

bootstrap();