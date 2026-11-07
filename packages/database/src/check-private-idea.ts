
/**
 * @module PrivateIdeaVerification
 *
 * @description
 * Retrieves the ID of an existing Private draft idea.
 *
 * @database PostgreSQL / start_force
 * @orm Prisma
 *
 * @security
 * This script reads only the idea ID.
 * It does not modify database records or expose
 * private idea descriptions.
 *
 * @remarks
 * Security tests need real identifiers.
 * Empty UUIDs are not undercover agents.
 */

import { config } from 'dotenv';
import { PrismaClient } from './generated/prisma/client.js';

// Load the root environment configuration.
config({
  path: '../../.env',
  override: true,
  quiet: true,
});

async function main() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is missing.');
  }

  // Prevent accidentally querying the test database.
  const databaseName = new URL(databaseUrl)
    .pathname.slice(1);

  if (databaseName !== 'start_force') {
    throw new Error('Wrong database selected.');
  }

  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: databaseUrl,
      },
    },
  });

  try {
    // Find one existing Private draft.
    const idea = await prisma.ideas.findFirst({
      where: {
        status: 'DRAFT',
        visibility: 'Private',
      },
      select: {
        id: true,
      },
    });

    if (!idea) {
      throw new Error('No Private draft idea found.');
    }

    // Print only the UUID for the next test.
    console.log(idea.id);
  } finally {
    // Standalone scripts should release connections.
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
