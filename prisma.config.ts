// prisma.config.ts — Prisma 7.x configuration
// In Prisma 7, database URL is configured here, not in schema.prisma datasource block.
import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env['DATABASE_URL']!,
  },
});
