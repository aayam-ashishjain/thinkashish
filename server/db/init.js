import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import pool from '../src/db.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');

  console.log('Applying Neon PostgreSQL schema...');
  await pool.query(schema);
  console.log('Seeding default site configuration and starter content...');
  await pool.query(seed);
  console.log('Database initialized cleanly.');
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Database init failed:', err);
    process.exit(1);
  });
