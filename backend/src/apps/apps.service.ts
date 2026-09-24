import { Injectable, NotFoundException } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { Repository } from 'typeorm';

import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

import { App } from './entities/app.entity.js';
import { CreateAppDto } from './dto/create-app.dto.js';
import { UpdateAppDto } from './dto/update-app.dto.js';

@Injectable()
export class AppsService {
  constructor(
    @InjectRepository(App)
    private readonly appsRepository: Repository<App>,
  ) {}

  async findAll(): Promise<App[]> {
    return this.appsRepository.find({
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async create(dto: CreateAppDto, icon: Express.Multer.File): Promise<App> {
    const iconPath = await this.saveIcon(icon);

    const app = this.appsRepository.create({
      ...dto,
      icon: iconPath,
    });

    return this.appsRepository.save(app);
  }

  async update(
    id: string,
    dto: UpdateAppDto,
    icon?: Express.Multer.File,
  ): Promise<App> {
    const app = await this.appsRepository.findOne({
      where: { id },
    });

    if (!app) {
      throw new NotFoundException('Приложение не найдено');
    }

    if (icon) {
      const iconPath = await this.saveIcon(icon);
      await this.removeIconFile(app.icon);
      app.icon = iconPath;
    }

    Object.assign(app, dto);

    return this.appsRepository.save(app);
  }

  async remove(id: string): Promise<void> {
    const app = await this.appsRepository.findOne({
      where: { id },
    });

    if (!app) {
      throw new NotFoundException('Приложение не найдено');
    }

    await this.removeIconFile(app.icon);
    await this.appsRepository.remove(app);
  }

  private async saveIcon(file: Express.Multer.File): Promise<string> {
    const extension = this.getIconExtension(file);
    const fileName = `${randomUUID()}${extension}`;
    const uploadDir = join(process.cwd(), 'uploads', 'apps', 'icons');

    await mkdir(uploadDir, {
      recursive: true,
    });

    const filePath = join(uploadDir, fileName);

    await writeFile(filePath, file.buffer);

    return `/uploads/apps/icons/${fileName}`;
  }

  private getIconExtension(file: Express.Multer.File) {
    const extension = extname(file.originalname).toLowerCase();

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

  private async removeIconFile(iconPath: string) {
    if (!iconPath?.startsWith('/uploads/')) {
      return;
    }

    const filePath = join(process.cwd(), iconPath);

    await unlink(filePath).catch(() => undefined);
  }
}
