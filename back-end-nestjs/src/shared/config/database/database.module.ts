import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { Administrador } from 'src/modules/auth/entities/administrador.entity';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.POSTGRES_HOST || 'localhost',
        port: parseInt(process.env.POSTGRES_PORT || '5432'),
        username: process.env.POSTGRES_USER || 'postgres',
        password: process.env.POSTGRES_PASSWORD || 'postgres',
        database: process.env.POSTGRES_DB || 'database_dev',
        entities: [Administrador],
        migrations: [join(__dirname, '../migrations/*.{ts,js}')],
        migrationsTableName: 'migrations',
        synchronize: process.env.NODE_ENV === 'development' ? true : false,
        migrationsRun: process.env.TYPEORM_MIGRATIONS_RUN === 'true',
        // O ambiente local roda com NODE_ENV=dev (nao "development") justamente
        // para manter o synchronize desligado e deixar as migracoes como unica
        // fonte do schema, como em producao. TYPEORM_LOGGING permite ligar o log
        // de SQL sem reativar o synchronize junto.
        logging:
          process.env.NODE_ENV === 'development' ||
          process.env.TYPEORM_LOGGING === 'true',
        autoLoadEntities: true,
      }),
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
