import * as bcrypt from 'bcrypt';
import * as CryptoJS from 'crypto-js';
import * as dotenv from 'dotenv';
import { Prisma, PrismaClient } from '../generated/client';

dotenv.config();

export const adminSeeder = async (prisma: PrismaClient) => {
  const hashedKey = process.env.ADMIN_PASSWORD_HASH_KEY as string;
  const superadminLoginId = process.env.SUPER_ADMIN_LOGINID as string;
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD as string;
  const adminData: Prisma.AdminsCreateManyInput[] = [
    {
      name: 'Super Admin',
      email: 'superadmin@gmail.com',
      phone: '0912312313',
      loginId: superadminLoginId,
      password: bcrypt.hashSync(superAdminPassword, 10),
      encryptPassword: CryptoJS.AES.encrypt(superAdminPassword, hashedKey).toString(),
      isSuperAdmin: true
    },
  ];

  await prisma.admins.createMany({
    data: adminData,
  });
};
