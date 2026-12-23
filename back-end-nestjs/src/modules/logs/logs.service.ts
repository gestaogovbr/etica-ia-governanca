/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  ILike,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { Log } from './entities/log.entity';
import { GetLogsQueryDto } from './dto/get-logs-query.dto';

const SENSITIVE_VALUE = 'DADO SENSIVEL';

// Chaves (case-insensitive) cujo valor nunca e persistido nem exibido.
const FULL_MASK_KEYS = new Set([
  'password',
  'senha',
  'token',
  'access_token',
  'refresh_token',
  'id_token',
  'authorization',
  'secret',
  'client_secret',
  'code_verifier',
]);

// Identificadores pessoais: mantem os ultimos 4 caracteres para correlacao
// (ex.: CPF usado em compartilhamento de projeto).
const PARTIAL_MASK_KEYS = new Set(['social_number', 'cpf']);

@Injectable()
export class LogsService {
  constructor(@InjectRepository(Log) private repo: Repository<Log>) {}

  async write(entry: Partial<Log>) {
    const log = this.repo.create(this.sanitizeLogEntry(entry));
    return this.repo.save(log);
  }

  async search(q: GetLogsQueryDto) {
    const limit = Math.min(Math.max(q.limit ?? 100, 1), 500);

    // datas
    let dateWhere: any = undefined;
    if (q.from && q.to) dateWhere = Between(new Date(q.from), new Date(q.to));
    else if (q.from) dateWhere = MoreThanOrEqual(new Date(q.from));
    else if (q.to) dateWhere = LessThanOrEqual(new Date(q.to));

    // user pode ser email ou id numérico
    const userEmail =
      q.user && q.user.includes('@') ? q.user.toLowerCase().trim() : undefined;
    const userId =
      q.user && !q.user.includes('@') && !isNaN(Number(q.user))
        ? Number(q.user)
        : undefined;

    const where: any = {};
    if (userEmail) where.user_email = ILike(`%${userEmail}%`);
    if (userId) where.user_id = userId;
    if (q.route) where.route = ILike(`%${q.route}%`);
    if (q.action) where.action = q.action;
    if (q.module) where.module = q.module;
    if (dateWhere) where.date_created = dateWhere;

    const rows = await this.repo.find({
      where,
      order: { date_created: 'DESC', id: 'DESC' },
      take: limit,
    });

    return rows.map((log) => this.sanitizeLogEntry(log));
  }

  private sanitizeLogEntry<T extends Partial<Log>>(entry: T): T {
    return {
      ...entry,
      detail: this.sanitizeSensitiveJson(this.toPlainJson(entry.detail)),
    };
  }

  // Normaliza para JSON puro (Date vira string ISO, undefined some) antes de percorrer.
  private toPlainJson(value: any): any {
    if (value === undefined || value === null) return value;
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return value;
    }
  }

  private sanitizeSensitiveJson(value: any): any {
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitizeSensitiveJson(item));
    }

    if (!value || typeof value !== 'object') {
      return value;
    }

    return Object.entries(value).reduce<Record<string, any>>(
      (acc, [key, item]) => {
        const normalizedKey = key.toLowerCase();
        if (FULL_MASK_KEYS.has(normalizedKey)) {
          acc[key] = SENSITIVE_VALUE;
        } else if (PARTIAL_MASK_KEYS.has(normalizedKey)) {
          acc[key] = this.partialMask(item);
        } else {
          acc[key] = this.sanitizeSensitiveJson(item);
        }
        return acc;
      },
      {},
    );
  }

  private partialMask(value: any) {
    if (typeof value !== 'string' || !value) return SENSITIVE_VALUE;
    return value.length <= 4
      ? SENSITIVE_VALUE
      : `***${value.slice(-4)}`;
  }
}
