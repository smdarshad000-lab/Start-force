
import {
  createDatabase,
  createPrismaClient,
} from '@stat-force/database';

import { env } from './config/env.js';

export const { db, pool } = createDatabase(
  env.databaseUrl,
);

export const prisma = createPrismaClient(
  env.databaseUrl,
);
