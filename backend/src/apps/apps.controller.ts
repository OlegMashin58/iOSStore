import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Get,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { AppsService } from './apps.service.js';
import { CreateAppDto } from './dto/create-app.dto.js';
import { ReorderAppsDto } from './dto/reorder-apps.dto.js';
import { SetAppVisibilityDto } from './dto/set-app-visibility.dto.js';
import { UpdateAppDto } from './dto/update-app.dto.js';
import { IconFileValidator } from './validators/icon-file.validator.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guards/admin.guard.js';

const iconParsePipe = (fileIsRequired: boolean) =>
  new ParseFilePipe({
    fileIsRequired,
    validators: [
      new MaxFileSizeValidator({
        maxSize: 2 * 1024 * 1024,
      }),
      new IconFileValidator({}),
    ],
  });

@Controller('apps')
export class AppsController {
  constructor(private readonly appsService: AppsService) {}

  @Get()
  async findAll() {
    return this.appsService.findAll();
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async findAdminApps() {
    return this.appsService.findAll(true);
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UseInterceptors(
    FileInterceptor('icon', {
      storage: memoryStorage(),
    }),
  )
  async create(
    @Body() dto: CreateAppDto,
    @UploadedFile(iconParsePipe(true))
    icon: Express.Multer.File,
  ) {
    return this.appsService.create(dto, icon);
  }

  @Put('order')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async reorder(@Body() dto: ReorderAppsDto) {
    await this.appsService.reorder(dto.appIds);
  }

  @Patch(':id/visibility')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async setVisibility(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetAppVisibilityDto,
  ) {
    await this.appsService.setVisibility(id, dto.isVisible);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UseInterceptors(
    FileInterceptor('icon', {
      storage: memoryStorage(),
    }),
  )
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAppDto,
    @UploadedFile(iconParsePipe(false))
    icon?: Express.Multer.File,
  ) {
    return this.appsService.update(id, dto, icon);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async remove(@Param('id') id: string) {
    await this.appsService.remove(id);

    return {
      success: true,
    };
  }
}
