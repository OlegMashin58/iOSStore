import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { Repository } from 'typeorm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SharedAccount } from './account.entity.js';
import { AccountsService } from './accounts.service.js';

const fields = {
  name: 'Олег',
  login: 'demo@example.org',
  password: ' тест 123! ',
};

async function setup() {
  const rows = new Map<string, SharedAccount>();
  const repo = {
    insert: (row: SharedAccount) => rows.set(row.id, row),
    find: () => [...rows.values()],
    findOneBy: ({ id, revision }: Partial<SharedAccount>) => {
      const row = rows.get(id!);
      return !revision || row?.revision === revision ? row : null;
    },
    update: ({ id }: SharedAccount, changes: Partial<SharedAccount>) => {
      rows.set(id, { ...rows.get(id)!, ...changes });
      return { affected: 1 };
    },
    delete: ({ id }: SharedAccount) => ({ affected: Number(rows.delete(id)) }),
  };
  const service = new AccountsService(
    repo as unknown as Repository<SharedAccount>,
    new ConfigService({
      ACCOUNTS_ENCRYPTION_KEY: randomBytes(32).toString('hex'),
    }),
  );
  const { id } = await service.create(fields);
  return { service, id, row: rows.get(id)! };
}

afterEach(() => vi.useRealTimers());

describe('Account access', () => {
  it('encrypts credentials and excludes passwords from the admin list', async () => {
    const { service, row, id } = await setup();
    expect(row.credentials).not.toContain(fields.login);
    expect(row.credentials).not.toContain(fields.password);
    expect(await service.list()).toEqual([
      { id, name: fields.name, login: fields.login },
    ]);
    await expect(service.read(row.credentials)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('keeps the account name private when sharing credentials', async () => {
    const { service, id } = await setup();
    const { token } = await service.issue(id);
    expect(await service.read(token)).toStrictEqual({
      login: fields.login,
      password: fields.password,
      remainingMs: expect.any(Number),
    });
  });

  it('expires each link exactly 15 minutes after issue, regardless of earlier reads', async () => {
    vi.useFakeTimers();
    const { service, id } = await setup();
    const first = await service.issue(id);
    vi.advanceTimersByTime(60_000);
    const second = await service.issue(id);
    vi.advanceTimersByTime(839_999);
    expect(await service.read(first.token)).toEqual({
      login: fields.login,
      password: fields.password,
      remainingMs: 1,
    });
    vi.advanceTimersByTime(1);
    await expect(service.read(first.token)).rejects.toThrow(NotFoundException);
    expect(await service.read(second.token)).toEqual({
      login: fields.login,
      password: fields.password,
      remainingMs: 60_000,
    });
  });

  it('invalidates old links on edit or deletion and keeps an omitted password', async () => {
    const { service, id } = await setup();
    const first = await service.issue(id);
    await service.update(id, { name: 'Новое имя', login: fields.login });
    await expect(service.read(first.token)).rejects.toThrow(NotFoundException);
    const next = await service.issue(id);
    expect((await service.read(next.token)).password).toBe(fields.password);
    await service.remove(id);
    await expect(service.read(next.token)).rejects.toThrow(NotFoundException);
  });
});
