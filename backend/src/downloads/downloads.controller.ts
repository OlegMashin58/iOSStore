import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Redirect,
  UseGuards,
} from '@nestjs/common';

import { DownloadsService } from './downloads.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CreateDownloadLinkDto } from './dto/create-download-link.dto.js';

@Controller()
export class DownloadsController {
  constructor(private readonly downloadsService: DownloadsService) {}

  @Post('download-links')
  @UseGuards(JwtAuthGuard)
  async createLinks(@Body() dto: CreateDownloadLinkDto) {
    return this.downloadsService.createLink(dto.appIds);
  }

  @Post('apps/:id/download-link')
  @UseGuards(JwtAuthGuard)
  async createLink(@Param('id') id: string) {
    return this.downloadsService.createLink([id]);
  }

  @Get('downloads/:token')
  async getLink(@Param('token') token: string) {
    return this.downloadsService.getLink(token);
  }

  @Get('downloads/:token/apps/:appId/manifest.plist')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  async getAppManifest(
    @Param('token') token: string,
    @Param('appId') appId: string,
  ) {
    return this.downloadsService.getManifest(token, appId);
  }

  @Get('downloads/:token/manifest.plist')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  async getManifest(@Param('token') token: string) {
    return this.downloadsService.getManifest(token);
  }

  @Get('downloads/:token/apps/:appId/file')
  @Header('Cache-Control', 'no-store')
  @Redirect()
  async downloadApp(
    @Param('token') token: string,
    @Param('appId') appId: string,
  ) {
    const url = await this.downloadsService.getFileUrl(token, appId);

    return {
      url,
      statusCode: 302,
    };
  }

  @Get('downloads/:token/file')
  @Header('Cache-Control', 'no-store')
  @Redirect()
  async download(@Param('token') token: string) {
    const url = await this.downloadsService.getFileUrl(token);

    return {
      url,
      statusCode: 302,
    };
  }
}
