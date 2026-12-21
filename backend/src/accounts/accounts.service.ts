import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from 'node:crypto';
import { Repository } from 'typeorm';
import { SharedAccount } from './account.entity.js';
import type { UpdateAccountDto } from './accounts.dto.js';

const linkLifetime = 15 * 60 * 1000;
type Credentials = { login: string; password: string };
type Ticket = { id: string; revision: string; expiresAt: number };

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(SharedAccount)
    private readonly accounts: Repository<SharedAccount>,
    private readonly config: ConfigService,
  ) {}

  private get key() {
    const key = this.config.get<string>('ACCOUNTS_ENCRYPTION_KEY');
    if (!key || !/^[a-f0-9]{64}$/i.test(key)) {
      throw new ServiceUnavailableException(
        'Account storage is not configured',
      );
    }
    return Buffer.from(key, 'hex');
  }

  // Distinct authenticated contexts prevent using stored credentials as a link.
  private seal(context: string, value: Credentials | Ticket) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    cipher.setAAD(Buffer.from(context));
    const data = Buffer.concat([
      cipher.update(JSON.stringify(value)),
      cipher.final(),
    ]);
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url');
  }

  private open<T>(context: string, value: string): T {
    const bytes = Buffer.from(value, 'base64url');
    if (bytes.length < 29 || bytes.toString('base64url') !== value) {
      throw new Error('Invalid payload');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      bytes.subarray(0, 12),
    );
    decipher.setAAD(Buffer.from(context));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const data = Buffer.concat([
      decipher.update(bytes.subarray(28)),
      decipher.final(),
    ]);
    return JSON.parse(data.toString('utf8')) as T;
  }

  private credentials(account: SharedAccount) {
    return this.open<Credentials>(account.id, account.credentials);
  }

  async list() {
    const rows = await this.accounts.find({
      order: { name: 'ASC', id: 'ASC' },
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      login: this.credentials(row).login,
    }));
  }

  async create(dto: UpdateAccountDto) {
    if (!dto.password) throw new BadRequestException('Password is required');
    const id = randomUUID();
    await this.accounts.insert({
      id,
      name: dto.name.trim(),
      credentials: this.seal(id, {
        login: dto.login.trim(),
        password: dto.password,
      }),
      revision: randomUUID(),
    });
    return { id };
  }

  async update(id: string, dto: UpdateAccountDto) {
    const account = await this.accounts.findOneBy({ id });
    if (!account) throw new NotFoundException();
    const password = dto.password ?? this.credentials(account).password;
    const updated = await this.accounts.update(
      { id, revision: account.revision },
      {
        name: dto.name.trim(),
        credentials: this.seal(id, { login: dto.login.trim(), password }),
        revision: randomUUID(),
      },
    );
    if (!updated.affected) throw new NotFoundException();
  }

  async remove(id: string) {
    const deleted = await this.accounts.delete({ id });
    if (!deleted.affected) throw new NotFoundException();
  }

  async issue(id: string) {
    const row = await this.accounts.findOneBy({ id });
    if (!row) throw new NotFoundException();
    const expiresAt = Date.now() + linkLifetime;
    const token = this.seal('account-link', {
      id,
      revision: row.revision,
      expiresAt,
    });
    return { token, expiresAt };
  }

  async read(token: string) {
    let ticket: Ticket;
    try {
      ticket = this.open<Ticket>('account-link', token);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new NotFoundException();
    }
    const { id, revision, expiresAt } = ticket;
    if (Date.now() >= expiresAt) throw new NotFoundException();
    const row = await this.accounts.findOneBy({ id, revision });
    const remainingMs = expiresAt - Date.now();
    if (!row || remainingMs <= 0) throw new NotFoundException();
    const { login, password } = this.credentials(row);
    return { login, password, remainingMs };
  }
}
