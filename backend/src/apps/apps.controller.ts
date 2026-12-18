import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  HttpCode,
  HttpStatus,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  Get,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { AppsService } from './apps.service.js';
import { CreateAppDto } from './dto/create-app.dto.js';
import { CreateAppCategoryDto } from './dto/create-app-category.dto.js';
import { ReorderAppsDto } from './dto/reorder-apps.dto.js';
import { SetAppVisibilityDto } from './dto/set-app-visibility.dto.js';
import { UpdateAppDto } from './dto/update-app.dto.js';
import { IconFileValidator } from './validators/icon-file.validator.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AdminGuard } from '../auth/guards/admin.guard.js';

const maxImageSize = 2 * 1024 * 1024;
const iconParsePipe = (fileIsRequired: boolean) =>
  new ParseFilePipe({
    fileIsRequired,
    validators: [
      new MaxFileSizeValidator({
        maxSize: maxImageSize,
      }),
      new IconFileValidator({}),
    ],
  });

const secondaryIconPipe = new ParseFilePipe({
  fileIsRequired: false,
  validators: [
    new MaxFileSizeValidator({ maxSize: maxImageSize }),
    new FileTypeValidator({
      fileType: /^image\/(?:jpeg|png|webp)$/,
      overrideMimeType: true,
    }),
  ],
});

type AppImageFiles = {
  icon?: Express.Multer.File[];
  secondaryIcon?: Express.Multer.File[];
};

const AppImagesInterceptor = FileFieldsInterceptor(
  [
    { name: 'icon', maxCount: 1 },
    { name: 'secondaryIcon', maxCount: 1 },
  ],
  { storage: memoryStorage(), limits: { fileSize: maxImageSize } },
);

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

  @Get('categories')
  @UseGuards(JwtAuthGuard, AdminGuard)
  findCategories() {
    return this.appsService.findCategories();
  }

  @Post('categories')
  @UseGuards(JwtAuthGuard, AdminGuard)
  createCategory(@Body() dto: CreateAppCategoryDto) {
    return this.appsService.createCategory(dto.name);
  }

  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeCategory(@Param('id', ParseUUIDPipe) id: string) {
    await this.appsService.removeCategory(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @UseInterceptors(AppImagesInterceptor)
  async create(
    @Body() dto: CreateAppDto,
    @UploadedFiles() files: AppImageFiles,
  ) {
    const icon = await iconParsePipe(true).transform(files?.icon?.[0]);
    const secondaryIcon = await secondaryIconPipe.transform(
      files?.secondaryIcon?.[0],
    );
    return this.appsService.create(dto, icon, secondaryIcon);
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
  @UseInterceptors(AppImagesInterceptor)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAppDto,
    @UploadedFiles() files: AppImageFiles,
  ) {
    const icon = await iconParsePipe(false).transform(files?.icon?.[0]);
    const secondaryIcon = await secondaryIconPipe.transform(
      files?.secondaryIcon?.[0],
    );
    return this.appsService.update(id, dto, icon, secondaryIcon);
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
