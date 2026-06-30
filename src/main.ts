import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as bodyParser from 'body-parser';
import * as express from 'express';
import * as path from 'path';
import { ClassSerializerInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

async function bootstrap() {
  const port = process.env.PORT ?? 3001;

  const app = await NestFactory.create(AppModule);
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.use(cookieParser());
  app.use(bodyParser.json({ limit: '10mb' }));
  app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

  // //DEVELOPMENT
  // // app.enableCors({
  // //   origin: (origin, callback) => {
  // //     const allowedOrigins = [
  // //       'http://localhost:3000', // laptop kamu sendiri
  // //       'http://192.168.1.10:3000', // frontend lain 1
  // //       'http://192.168.1.11:3000', // frontend lain 2
  // //       'http://192.168.1.12:3000', // dst
  // //     ];
  // //     if (!origin || allowedOrigins.includes(origin)) {
  // //       callback(null, true);
  // //     } else {
  // //       callback(new Error('Not allowed by CORS'));
  // //     }
  // //   },
  // //   credentials: true,
  // // });
  // app.enableCors({
  //   origin: true, // otomatis izinkan semua origin
  //   credentials: true,
  // });

  // PRODUCTION
  app.enableCors({
    origin: 'http://localhost:3000',
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('API Auth GIS')
    .setDescription('Dokumentasi API Auth')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // await app.listen(port); //LOCALHOSTF
  await app.listen(port, '0.0.0.0'); //IPCONFIG

  console.log(`Server running on http://localhost:${port}`);
  console.log(`Swagger running on http://localhost:${port}/api`);
}
bootstrap();
