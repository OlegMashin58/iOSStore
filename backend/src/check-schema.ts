import 'reflect-metadata';
import { DataSource } from 'typeorm';

// Run in the candidate container before replacing the live API.
const db = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST,
  port: Number(process.env.DATABASE_PORT),
  username: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  installExtensions: false,
  entities: [import.meta.dirname + '/**/*.entity.js'],
});

await db.initialize();
try {
  if (!db.entityMetadatas.length) throw new Error('No entities loaded');
  const { upQueries } = await db.driver.createSchemaBuilder().log();
  console.log(`Pending schema changes: ${upQueries.length}`);
  if (upQueries.length) {
    console.error('Apply a reviewed database migration before deploying.');
    process.exitCode = 1;
  }
} finally {
  await db.destroy();
}
