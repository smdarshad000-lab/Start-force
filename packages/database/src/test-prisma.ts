
import { config } from 'dotenv';
import { PrismaClient } from './generated/prisma/client.js';

config({
  path: '../../.env',
  override: true,
});

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing');
  }

  const databaseName = new URL(
    databaseUrl,
  ).pathname.slice(1);

  if (databaseName !== 'start_force') {
    throw new Error(
      `Wrong database: ${databaseName}`,
    );
  }

  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });

  try {
    const [
      usersCount,
      ideasCount,
      researchCount,
      publicIdeasCount,
    ] = await Promise.all([
      prisma.users.count(),
      prisma.ideas.count(),
      prisma.research_items.count(),
      prisma.ideas.count({
        where: {
          status: 'PUBLISHED',
          visibility: 'Public',
        },
      }),
    ]);

    console.log('Database:', databaseName);
    console.log('Users:', usersCount);
    console.log('Ideas:', ideasCount);
    console.log('Research:', researchCount);
    console.log('Public ideas:', publicIdeasCount);

    const farmConnect =
      await prisma.ideas.findFirst({
        where: {
          title: 'FarmConnect',
        },
        select: {
          id: true,
          title: true,
          status: true,
          visibility: true,
          owner_id: true,
        },
      });

    console.log('FarmConnect:', farmConnect);

    const publicIdeas =
      await prisma.ideas.findMany({
        where: {
          status: 'PUBLISHED',
          visibility: 'Public',
        },
        select: {
          title: true,
          category: true,
          stage: true,
        },
        orderBy: {
          title: 'asc',
        },
      });

    console.table(publicIdeas);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
