import { ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';
import { StorageService } from '../storage/storage.service.js';

export const CDN_ORIGIN_HEADER = 'x-ipa-origin-secret';
export const IPA_ETAG_PATTERN = /^"[\x21\x23-\x7e]{1,96}"$/;

@Injectable()
export class IpaCdnService {
  private readonly originSecret: Buffer | null;
  private readonly cdn: {
    baseUrl: URL;
    signingKey: string;
    appId?: string;
  } | null;

  constructor(
    config: ConfigService,
    private readonly storage: StorageService,
  ) {
    const originSecret = config.get<string>('IPA_CDN_ORIGIN_SECRET')?.trim();
    this.originSecret = originSecret ? Buffer.from(originSecret) : null;

    const address = config.get<string>('IPA_CDN_URL')?.trim();
    const signingKey = config.get<string>('IPA_CDN_SECURE_TOKEN')?.trim();
    this.cdn = null;
    if (address || signingKey) {
      if (!address || !signingKey || !originSecret) {
        throw new Error(
          'IPA CDN requires a URL, Secure Token and origin secret',
        );
      }
      const baseUrl = new URL(address);
      if (
        baseUrl.protocol !== 'https:' ||
        baseUrl.pathname !== '/' ||
        baseUrl.username ||
        baseUrl.password ||
        baseUrl.search ||
        baseUrl.hash
      ) {
        throw new Error('IPA_CDN_URL must be an HTTPS origin');
      }
      this.cdn = {
        baseUrl,
        signingKey,
        appId: config.get<string>('IPA_CDN_APP_ID')?.trim() || undefined,
      };
    }
  }

  assertOriginAuthorized(appId: string, header: string | undefined) {
    const supplied = Buffer.from(header ?? '');
    if (
      !this.cdn ||
      (this.cdn.appId && this.cdn.appId !== appId) ||
      !this.originSecret ||
      supplied.length !== this.originSecret.length ||
      !timingSafeEqual(supplied, this.originSecret)
    ) {
      throw new ForbiddenException();
    }
  }

  async getDownloadUrl(appId: string, key: string, expiresIn: number) {
    if (!this.cdn || (this.cdn.appId && this.cdn.appId !== appId)) return null;

    const { ETag } = await this.storage.getFileMetadata(key);
    if (!ETag || !IPA_ETAG_PATTERN.test(ETag)) return null;

    const revision = Buffer.from(ETag).toString('base64url');
    const path = `/api/cdn-origin/ipa/${appId}/${revision}.ipa`;
    const expires = Math.floor(Date.now() / 1000) + expiresIn;
    // CDNvideo local authorization signs the resource path without IP binding.
    const token = createHash('md5')
      .update(`${this.cdn.signingKey}${path}${expires}`)
      .digest('base64url');
    return new URL(`/md5(${token},${expires})${path}`, this.cdn.baseUrl).href;
  }
}
