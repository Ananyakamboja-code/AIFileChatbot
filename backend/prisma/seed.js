import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Optional seed: creates a demo local user so you can log in immediately.
 * Email:    demo@example.com
 * Password: Password123
 */
async function main() {
  const email = 'demo@example.com';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('[seed] demo user already exists, skipping');
    return;
  }
  const passwordHash = await bcrypt.hash('Password123', 12);
  await prisma.user.create({
    data: { name: 'Demo User', email, passwordHash, authProvider: 'LOCAL' },
  });
  console.log('[seed] created demo user demo@example.com / Password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
