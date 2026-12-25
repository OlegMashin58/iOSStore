import { ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { StorageService } from '../storage/storage.service.js';
import { IpaCdnService } from './ipa-cdn.service.js';

const appId = '12064c43-dee5-475f-8568-f87f48c25fa0';
const otherApp = '58163c71-0324-431e-a4e4-5afcc4a6826e';
const settings = {
  IPA_CDN_URL: 'https://cdn.example.test',
  IPA_CDN_SECURE_TOKEN: 'test-signing-key',
  IPA_CDN_ORIGIN_SECRET: 'test-origin-key',
  IPA_CDN_APP_ID: appId,
};

function makeService(values: Record<string, string> = settings) {
  const getFileMetadata = vi.fn().mockResolvedValue({ ETag: '"fixture"' });
  const service = new IpaCdnService(new ConfigService(values), {
    getFileMetadata,
  } as unknown as StorageService);
  return { service, getFileMetadata };
}

afterEach(() => vi.restoreAllMocks());

describe('IPA CDN', () => {
  it('uses S3 mode by default without extra metadata requests', async () => {
    const { service, getFileMetadata } = makeService({});
    expect(await service.getDownloadUrl(appId, 'fixture.ipa', 300)).toBeNull();
    expect(getFileMetadata).not.toHaveBeenCalled();
    expect(() =>
      service.assertOriginAuthorized(appId, 'test-origin-key'),
    ).toThrow(ForbiddenException);
  });

  it('matches the CDNvideo URL format and signs the ETag-specific file path', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_704_067_200_000);
    const { service, getFileMetadata } = makeService();
    expect(await service.getDownloadUrl(appId, 'fixture.ipa', 300)).toBe(
      `https://cdn.example.test/md5(nTz5GIAtv-lwtV1x7qFkWA,1704067500)/api/cdn-origin/ipa/${appId}/ImZpeHR1cmUi.ipa`,
    );
    expect(getFileMetadata).toHaveBeenCalledExactlyOnceWith('fixture.ipa');
    getFileMetadata.mockResolvedValue({ ETag: '"updated"' });
    expect(await service.getDownloadUrl(appId, 'fixture.ipa', 300)).toContain(
      '/InVwZGF0ZWQi.ipa',
    );
  });

  it('restricts the pilot and rejects missing or wrong origin credentials', async () => {
    const { service, getFileMetadata } = makeService();
    expect(
      await service.getDownloadUrl(otherApp, 'fixture.ipa', 300),
    ).toBeNull();
    expect(getFileMetadata).not.toHaveBeenCalled();
    expect(() =>
      service.assertOriginAuthorized(otherApp, 'test-origin-key'),
    ).toThrow(ForbiddenException);
    expect(() => service.assertOriginAuthorized(appId, undefined)).toThrow(
      ForbiddenException,
    );
    expect(() =>
      service.assertOriginAuthorized(appId, 'fake-origin-key'),
    ).toThrow(ForbiddenException);
    expect(() =>
      service.assertOriginAuthorized(appId, 'test-origin-key'),
    ).not.toThrow();
  });

  it('rejects incomplete configuration', () => {
    expect(() => makeService({ IPA_CDN_URL: settings.IPA_CDN_URL })).toThrow(
      'IPA CDN requires',
    );
  });
});
