// Usage:
//   ADMIN_EMAIL=me@site.com ADMIN_PASSWORD='a-long-passphrase' ADMIN_NAME='Me' \
//   npx tsx --env-file=.env scripts/create-admin.ts
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';
import { slugify } from '@/lib/slug';

async function main() {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const name = 'Arup Sarkar';
    const slug = slugify(name);

    if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
    if (password.length < 6 || password.length > 72) {
        throw new Error('Password must be 6 to 72 characters');
    }

    const hash = await bcrypt.hash(password, 12);

    const user = await prisma.user.upsert({
        where: { email: email },
        create: { name: name, slug: slug, email: email, password: hash, role: 'ADMIN' },
        update: { password: hash, role: 'ADMIN', loginAttempt: 0, lockedUntil: null },
    });

    console.log(`Admin ready: ${user.email} (id ${user.id})`);
}

main()
    .catch((e) => {
        console.error(e.message);
        process.exit(1);
    })
    .finally(() => prisma.$disconnect());
