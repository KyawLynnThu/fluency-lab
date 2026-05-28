import { Logger, RequestMethod, ValidationPipe, VersioningType } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import compression from 'compression';

import { AppModule } from './app.module';
import { AllExceptionsFilter } from './lib/interceptors/all-exception.filter';
import { ResponseInterceptor } from './lib/interceptors/response.interceptor';

async function bootstrap() {
  const PORT = process.env.ADMIN_PORT || 8001;

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'debug', 'verbose'],
  });

  app.setGlobalPrefix('admin/api', {
    exclude: [
      { path: '', method: RequestMethod.GET }
    ],
  });

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.enableCors({
    allowedHeaders: '*',
    origin: '*',
    credentials: true,
  });
  app.use(compression());

  app.useGlobalInterceptors(new ResponseInterceptor(new Reflector()));
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  app.enableShutdownHooks();

  await app.listen(PORT);
  Logger.debug(`🚀 Fluency Lab Admin Service is running on: ${await app.getUrl()}`);
}
void bootstrap();
