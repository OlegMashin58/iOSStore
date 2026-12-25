import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { In, Repository } from 'typeorm';

import { StorageService } from '../storage/storage.service.js';
import { App } from '../apps/entities/app.entity.js';
import { DownloadLink } from './entities/download-link.entity.js';
import { IpaCdnService } from './ipa-cdn.service.js';

@Injectable()
export class DownloadsService {
  constructor(
    @InjectRepository(DownloadLink)
    private readonly downloadLinkRepository: Repository<DownloadLink>,

    @InjectRepository(App)
    private readonly appRepository: Repository<App>,

    private readonly storageService: StorageService,
    private readonly ipaCdn: IpaCdnService,
  ) {}

  /**
   * Создание публичной ссылки на одно или несколько приложений.
   * Ссылка действует 3 часа.
   */
  async createLink(appIds: string[]) {
    const uniqueIds = [...new Set(appIds)];

    const apps = await this.appRepository.find({
      where: {
        id: In(uniqueIds),
      },
    });

    if (apps.length !== uniqueIds.length) {
      throw new NotFoundException('Одно или несколько приложений не найдены');
    }

    for (const app of apps) {
      this.assertAppReady(app);
    }

    const appsById = new Map(apps.map((app) => [app.id, app]));
    const orderedApps = uniqueIds.map((id) => appsById.get(id)!);

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3 * 60 * 60 * 1000);

    const downloadLink = this.downloadLinkRepository.create({
      token,
      expiresAt,
      apps: orderedApps,
    });

    await this.downloadLinkRepository.save(downloadLink);

    return {
      token,
      url: `/download/${token}`,
      expiresAt,
    };
  }

  /**
   * Получение информации для страницы скачивания.
   */
  async getLink(token: string) {
    const link = await this.findLink(token, true);

    const apps = await Promise.all(
      link.apps.map(async (app) => ({
        id: app.id,
        name: app.name,
        alternateName: app.alternateName,
        descriptionMarkdown: app.descriptionMarkdown,
        category: app.category,
        categories: app.categories,
        icon: app.icon,
        secondaryIcon: app.secondaryIcon,
        version: app.appVersion?.trim() || app.bundleVersion,
        minimumIosVersion: app.minimumIosVersion || null,
        sizeBytes: app.s3Key
          ? await this.storageService.getFileSize(app.s3Key).catch(() => null)
          : null,
      })),
    );

    return { apps, expiresAt: link.expiresAt };
  }

  /**
   * Получение временной ссылки на IPA.
   */
  async getFileUrl(token: string, appId?: string) {
    const link = await this.findLink(token);
    const app = this.getAppFromLink(link, appId);

    if (!app.s3Key) {
      throw new NotFoundException('Файл приложения не найден');
    }

    return this.getIpaUrl(app, 60 * 5);
  }

  /**
   * Генерация manifest.plist для iOS.
   */
  async getManifest(token: string, appId?: string) {
    const link = await this.findLink(token);
    const app = this.getAppFromLink(link, appId);

    this.assertAppReady(app);

    const ipaUrl = await this.getIpaUrl(app, 60 * 60);

    return this.buildManifest({
      name: app.name,
      bundleIdentifier: app.bundleIdentifier!,
      bundleVersion: app.bundleVersion!,
      ipaUrl,
    });
  }

  private async getIpaUrl(app: App, expiresIn: number) {
    const key = app.s3Key!;
    const cdnUrl = await this.ipaCdn
      .getDownloadUrl(app.id, key, expiresIn)
      .catch(() => null);
    return cdnUrl ?? this.storageService.getDownloadUrl(key, expiresIn);
  }

  private async findLink(token: string, includeDetails = false) {
    const query = this.downloadLinkRepository
      .createQueryBuilder('link')
      .leftJoinAndSelect('link.apps', 'app')
      .where('link.token = :token', { token });

    if (includeDetails) {
      query
        .leftJoinAndSelect('app.categories', 'category')
        .addSelect('app.descriptionMarkdown');
    }

    const link = await query.getOne();

    this.validateLink(link);

    return link;
  }

  private validateLink(
    link: DownloadLink | null,
  ): asserts link is DownloadLink & {
    apps: App[];
  } {
    if (!link) {
      throw new NotFoundException('Ссылка не найдена');
    }

    if (link.expiresAt <= new Date()) {
      throw new NotFoundException('Срок действия ссылки истёк');
    }

    if (!link.apps?.length) {
      throw new NotFoundException('Приложения не найдены');
    }
  }

  private getAppFromLink(link: DownloadLink & { apps: App[] }, appId?: string) {
    if (appId) {
      const app = link.apps.find((item) => item.id === appId);

      if (!app) {
        throw new NotFoundException('Приложение не найдено в этой ссылке');
      }

      return app;
    }

    if (link.apps.length === 1) {
      return link.apps[0];
    }

    throw new BadRequestException('Укажите приложение для установки');
  }

  private assertAppReady(app: App) {
    if (!app.s3Key) {
      throw new NotFoundException(
        `Для приложения «${app.name}» не указан файл в S3`,
      );
    }

    if (!app.bundleIdentifier) {
      throw new NotFoundException(
        `Для приложения «${app.name}» не указан Bundle Identifier`,
      );
    }

    if (!app.bundleVersion) {
      throw new NotFoundException(
        `Для приложения «${app.name}» не указана версия`,
      );
    }
  }

  private buildManifest(params: {
    name: string;
    bundleIdentifier: string;
    bundleVersion: string;
    ipaUrl: string;
  }) {
    const { name, bundleIdentifier, bundleVersion, ipaUrl } = params;

    return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>items</key>
  <array>
    <dict>
      <key>assets</key>
      <array>
        <dict>
          <key>kind</key>
          <string>software-package</string>
          <key>url</key>
          <string>${this.escapeXml(ipaUrl)}</string>
        </dict>
      </array>

      <key>metadata</key>
      <dict>
        <key>bundle-identifier</key>
        <string>${this.escapeXml(bundleIdentifier)}</string>

        <key>bundle-version</key>
        <string>${this.escapeXml(bundleVersion)}</string>

        <key>kind</key>
        <string>software</string>

        <key>title</key>
        <string>${this.escapeXml(name)}</string>
      </dict>
    </dict>
  </array>
</dict>
</plist>`;
  }

  private escapeXml(value: string) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
