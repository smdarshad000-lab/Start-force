
import { PrismaClient } from './generated/prisma/client.js';

export function createPrismaClient(
  databaseUrl: string,
): PrismaClient {
  const url = new URL(databaseUrl);

  if (
    url.protocol !== 'postgresql:' &&
    url.protocol !== 'postgres:'
  ) {
    throw new Error(
      'Prisma requires a PostgreSQL connection URL.',
    );
  }

  return new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });
}
