import { ConfigService } from '@nestjs/config';
import { PrismaPg } from "@prisma/adapter-pg";
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import * as pg from 'pg';
import { readReplicas } from '@prisma/extension-read-replicas';
import { PrismaClient } from './generated/client';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(PrismaService.name);
    private prisma: PrismaClient;

    constructor(private readonly configService: ConfigService) {
        this.createMainClient();
    }

    private createMainClient() {
        const mainPool = new pg.Pool({
            connectionString: this.configService.getOrThrow('DATABASE_URL'),
            max: 20,
        });
        const replicaPool = new pg.Pool({
            connectionString: this.configService.getOrThrow('READ_DATABASE_URL'),
            max: 20,
        });

        const replicaClient = new PrismaClient({
            adapter: new PrismaPg(replicaPool),
        }) as unknown as PrismaClient;

        const baseClient = new PrismaClient({
            adapter: new PrismaPg(mainPool),
            log: ['error'],
        }) as unknown as PrismaClient;

        this.prisma = baseClient.$extends(
            readReplicas({
                replicas: [replicaClient],
            }),
        ) as unknown as PrismaClient;
    }

    async onModuleInit() {
        await this.prisma.$connect();
        this.logger.debug('DB Connected');
    }

    getClient(): PrismaClient {
        return this.prisma;
    }

    async onModuleDestroy() {
        await this.prisma.$disconnect();
        this.logger.debug('DB Disconnected');
    }
}