import { Pool } from 'pg';

const pool = new Pool({
  user: process.env.DB_USER || 'root',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'mydatabase',
  password: process.env.DB_PASSWORD || 'rootpassword',
  port: Number(process.env.DB_PORT) || 5432,
});

export default pool;
