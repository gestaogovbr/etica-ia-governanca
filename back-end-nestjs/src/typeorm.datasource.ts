import { DataSource } from 'typeorm';
import { join } from 'path';

export default new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  username: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'postgres',
  database: process.env.POSTGRES_DB || 'database_dev',
  entities: [join(__dirname, 'modules/**/*.entity.{js,ts}')],
  migrations: [join(__dirname, 'shared/migrations/*.{js,ts}')],
  migrationsTableName: 'migrations',
  synchronize: false,
});
