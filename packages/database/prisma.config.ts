import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

config({
  path: '../../.env',
  override: true,
});

export default defineConfig({
  schema: 'prisma/schema.prisma',

  migrations: {
    path: 'prisma/migrations',
  },

  engine: 'classic',

  datasource: {
    url: env('DATABASE_URL'),
  },
});