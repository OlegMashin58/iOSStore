import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { EntityManager, QueryFailedError, Repository } from 'typeorm';

import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

import { App } from './entities/app.entity.js';
import { AppCategory } from './entities/app-category.entity.js';
import { CreateAppDto } from './dto/create-app.dto.js';
import { UpdateAppDto } from './dto/update-app.dto.js';

@Injectable()
export class AppsService {
  constructor(
    @InjectRepository(App)
    private readonly appsRepository: Repository<App>,
    @InjectRepository(AppCategory)
    private readonly categoriesRepository: Repository<AppCategory>,
  ) {}

  async findAll(includeHidden = false): Promise<App[]> {
    const query = this.appsRepository
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.categories', 'category')
      .orderBy('app.sortOrder', 'ASC', 'NULLS FIRST')
      .addOrderBy('app.createdAt', 'DESC')
      .addOrderBy('app.id', 'ASC')
      .addOrderBy('category.name', 'ASC');

    if (includeHidden) {
      return query
        .addSelect(['app.isVisible', 'app.descriptionMarkdown'])
        .getMany();
    }

    return query.where('app.isVisible = TRUE').getMany();
  }

  findCategories() {
    return this.categoriesRepository.find({ order: { name: 'ASC' } });
  }

  async createCategory(name: string) {
    const category = this.categoriesRepository.create({
      name,
      normalizedName: name.toLowerCase(),
    });

    try {
      const { id } = await this.categoriesRepository.save(category);
      return { id, name };
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === '23505'
      ) {
        throw new ConflictException('Категория с таким названием уже есть');
      }
      throw error;
    }
  }

  async removeCategory(id: string) {
    const result = await this.categoriesRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException('Категория не найдена');
    }
  }

  async setVisibility(id: string, isVisible: boolean): Promise<void> {
    const result = await this.appsRepository.update(id, { isVisible });

    if (!result.affected) {
      throw new NotFoundException('Приложение не найдено');
    }
  }

  async reorder(appIds: string[]): Promise<void> {
    await this.appsRepository.manager.transaction(async (manager) => {
      // Keep the list stable while checking and replacing its order.
      await manager.query('LOCK TABLE apps IN SHARE ROW EXCLUSIVE MODE');
      const apps = await manager.find(App, { select: { id: true } });
      const existingIds = new Set(apps.map((app) => app.id));

      if (
        existingIds.size !== appIds.length ||
        appIds.some((id) => !existingIds.has(id))
      ) {
        throw new ConflictException('Список приложений изменился');
      }

      await manager.query(
        `UPDATE apps
         SET "sortOrder" = positions.ordinal::integer
         FROM unnest($1::uuid[]) WITH ORDINALITY AS positions(id, ordinal)
         WHERE apps.id = positions.id`,
        [appIds],
      );
    });
  }

  async create(
    {
      categoryIds,
      alternateName,
      descriptionMarkdown,
      ...details
    }: CreateAppDto,
    icon: Express.Multer.File,
    secondaryIcon?: Express.Multer.File,
  ): Promise<App> {
    const newFiles: string[] = [];

    return this.appsRepository.manager
      .transaction(async (manager) => {
        const categories = await this.getCategories(manager, categoryIds ?? []);
        const app = manager.create(App, {
          ...details,
          categories,
          category: categories.length ? null : (details.category ?? null),
          name: details.name.trim(),
          alternateName: alternateName?.trim() || null,
          descriptionMarkdown: descriptionMarkdown?.trim()
            ? descriptionMarkdown
            : null,
          icon: await this.saveIcon(icon, newFiles),
          secondaryIcon: secondaryIcon
            ? await this.saveIcon(secondaryIcon, newFiles, true)
            : null,
        });

        return manager.save(app);
      })
      .catch(async (error: unknown) => {
        await Promise.all(newFiles.map((file) => this.removeIconFile(file)));
        throw error;
      });
  }

  async update(
    id: string,
    {
      categoryIds,
      alternateName,
      descriptionMarkdown,
      removeSecondaryIcon,
      ...details
    }: UpdateAppDto,
    icon?: Express.Multer.File,
    secondaryIcon?: Express.Multer.File,
  ): Promise<App> {
    const newFiles: string[] = [];
    const oldFiles: (string | null)[] = [];
    const updatedApp = await this.appsRepository.manager
      .transaction(async (manager) => {
        const app = await this.findForUpdate(manager, id);

        const suppliedDetails = Object.fromEntries(
          Object.entries(details).filter(([, value]) => value !== undefined),
        );
        Object.assign(app, suppliedDetails);
        if (details.name !== undefined) {
          app.name = details.name.trim();
        }
        if (alternateName !== undefined) {
          app.alternateName = alternateName?.trim() || null;
        }
        if (descriptionMarkdown !== undefined) {
          app.descriptionMarkdown = descriptionMarkdown?.trim()
            ? descriptionMarkdown
            : null;
        }
        if (categoryIds != null) {
          app.categories = await this.getCategories(manager, categoryIds);
          if (app.categories.length) app.category = null;
        }
        if (icon) {
          oldFiles.push(app.icon);
          app.icon = await this.saveIcon(icon, newFiles);
        }
        if (secondaryIcon || removeSecondaryIcon) {
          oldFiles.push(app.secondaryIcon);
          app.secondaryIcon = secondaryIcon
            ? await this.saveIcon(secondaryIcon, newFiles, true)
            : null;
        }

        return manager.save(app);
      })
      .catch(async (error: unknown) => {
        await Promise.all(newFiles.map((file) => this.removeIconFile(file)));
        throw error;
      });

    await Promise.all(oldFiles.map((file) => this.removeIconFile(file)));
    return updatedApp;
  }

  async remove(id: string): Promise<void> {
    const files = await this.appsRepository.manager.transaction(
      async (manager) => {
        const app = await this.findForUpdate(manager, id);
        const { icon, secondaryIcon } = app;
        await manager.remove(app);
        return [icon, secondaryIcon];
      },
    );
    await Promise.all(files.map((file) => this.removeIconFile(file)));
  }

  private async getCategories(manager: EntityManager, categoryIds: string[]) {
    if (!categoryIds.length) return [];

    const categories = await manager
      .createQueryBuilder(AppCategory, 'category')
      .where('category.id IN (:...categoryIds)', { categoryIds })
      .orderBy('category.id')
      .setLock('pessimistic_read')
      .getMany();

    if (categories.length !== categoryIds.length) {
      throw new BadRequestException('Одна или несколько категорий не найдены');
    }
    return categories;
  }

  private async findForUpdate(manager: EntityManager, id: string) {
    // Take the table lock before the row lock, in the same order as reorder().
    await manager.query('LOCK TABLE apps IN ROW EXCLUSIVE MODE');
    const app = await manager.findOne(App, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!app) {
      throw new NotFoundException('Приложение не найдено');
    }
    return app;
  }

  private async saveIcon(
    file: Express.Multer.File,
    newFiles: string[],
    useDetectedType = false,
  ): Promise<string> {
    const extension = this.getIconExtension(file, useDetectedType);
    const fileName = `${randomUUID()}${extension}`;
    const uploadDir = join(process.cwd(), 'uploads', 'apps', 'icons');

    await mkdir(uploadDir, {
      recursive: true,
    });

    const iconPath = `/uploads/apps/icons/${fileName}`;
    newFiles.push(iconPath);
    await writeFile(join(uploadDir, fileName), file.buffer);

    return iconPath;
  }

  private getIconExtension(
    file: Express.Multer.File,
    useDetectedType: boolean,
  ) {
    const extension = useDetectedType
      ? ''
      : extname(file.originalname).toLowerCase();

    if (extension) {
      return extension;
    }

    if (file.mimetype === 'image/svg+xml') {
      return '.svg';
    }

    if (file.mimetype === 'image/png') {
      return '.png';
    }

    if (file.mimetype === 'image/webp') {
      return '.webp';
    }

    return '.jpg';
  }

  private async removeIconFile(iconPath: string | null) {
    if (!iconPath?.startsWith('/uploads/')) {
      return;
    }

    const filePath = join(process.cwd(), iconPath);

    await unlink(filePath).catch(() => undefined);
  }
}
