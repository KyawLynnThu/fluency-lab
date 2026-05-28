import { Global, Module } from '@nestjs/common';
import { PrismaService } from '@app/prisma/prisma';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule { }
