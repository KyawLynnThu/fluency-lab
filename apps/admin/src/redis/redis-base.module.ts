import { HttpModule } from '@nestjs/axios';
import { Module, Global, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import IORedis from 'ioredis';

import { TelegramService } from '../lib/helpers/telegram-noti';

@Global()
@Module({
  imports: [HttpModule],
  providers: [
    TelegramService,
    {
      provide: 'IOREDIS_CLIENT',
      useFactory: (
        configService: ConfigService,
        telegramService: TelegramService,
      ) => {
        const logger = new Logger('RedisClient');
        const redisHost = configService.getOrThrow<string>('REDIS_HOST');
        const redis = new IORedis(redisHost, {
          maxRetriesPerRequest: null, // ✅ required by BullMQ
          retryStrategy: (times) => {
            const msg = `♻️ IO Redis reconnect attempt #${times}, waiting 10s...`;
            const delay = 10000; // retry every 10s
            telegramService.sendMessage(msg).catch(console.error);
            return delay;
          },
        });

        redis.on('connect', () => {
          const msg = '🔄 Redis: connecting...';
          logger.verbose(msg);
          telegramService.sendMessage(msg).catch(() => { });
        });

        redis.on('ready', () => {
          const msg = '✅ Redis: connected & ready';
          logger.verbose(msg);
          telegramService.sendMessage(msg).catch(() => { });
        });

        redis.on('end', () => {
          const msg = '⚠️ Redis: connection closed, retrying...';
          logger.warn(msg);
          telegramService.sendMessage(msg).catch(() => { });
        });

        redis.on('reconnecting', () => {
          const msg = '♻️ Redis: reconnecting...';
          logger.warn(msg);
          telegramService.sendMessage(msg).catch(() => { });
        });

        redis.on('error', (err: Error) => {
          const msg = `❌ Redis error: ${err.message}`;
          logger.error(msg);
          telegramService.sendMessage(msg).catch(() => { });
        });

        logger.verbose('✅ Base Redis client connected successfully');

        return redis;
      },
      inject: [ConfigService, TelegramService],
    },
  ],
  exports: ['IOREDIS_CLIENT'],
})
export class RedisModule { }
