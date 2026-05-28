

import { PrismaClient } from 'generated/prisma/client';
import { adminSeeder } from './seeds/admin.seed';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Start seeding ... 🌱');
  try {
    await adminSeeder(prisma);
    console.log('Admin seeding finished ... 🌱');
    console.log('Seeding finished ... 🌱');
  } catch (err) {
    console.log(err);
    console.log('Seeding failed ... ⚠️');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
