import {
  BadGatewayException,
  Controller,
  Get,
  HttpException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { S3ServiceException } from '@aws-sdk/client-s3';
import type { Request, Response } from 'express';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Repository } from 'typeorm';
import { App } from '../apps/entities/app.entity.js';
import { StorageService } from '../storage/storage.service.js';
import {
  CDN_ORIGIN_HEADER,
  IPA_ETAG_PATTERN,
  IpaCdnService,
} from './ipa-cdn.service.js';

@Controller('cdn-origin/ipa')
export class IpaCdnOriginController {
  constructor(
    @InjectRepository(App) private readonly apps: Repository<App>,
    private readonly storage: StorageService,
    private readonly cdn: IpaCdnService,
  ) {}

  @Get(':appId/:revision.ipa')
  async serve(
    @Param('appId', ParseUUIDPipe) appId: string,
    @Param('revision') revision: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    res.set('Cache-Control', 'no-store');
    this.cdn.assertOriginAuthorized(appId, req.get(CDN_ORIGIN_HEADER));
    if (!/^[A-Za-z0-9_-]{4,132}$/.test(revision)) throw new NotFoundException();
    const etag = Buffer.from(revision, 'base64url').toString('utf8');
    if (!IPA_ETAG_PATTERN.test(etag)) throw new NotFoundException();

    const app = await this.apps.findOne({
      where: { id: appId },
      select: { s3Key: true },
    });
    if (!app?.s3Key) throw new NotFoundException();

    const range = req.method === 'GET' ? req.get('range') : undefined;
    if (range && !/^bytes=(?:\d+-\d*|-\d+)$/i.test(range)) {
      throw new HttpException('Expected a single byte range', 400);
    }

    const disconnect = new AbortController();
    res.once('close', () => {
      if (!res.writableFinished) disconnect.abort();
    });
    if (res.destroyed) return;

    try {
      // Express routes HEAD requests through the GET handler unless a HEAD route exists.
      if (req.method === 'HEAD') {
        this.setFileHeaders(
          res,
          await this.storage.getFileMetadata(
            app.s3Key,
            etag,
            AbortSignal.any([disconnect.signal, AbortSignal.timeout(2500)]),
          ),
        );
        res.status(200).end();
        return;
      }

      const file = await this.storage.getFileStream(
        app.s3Key,
        etag,
        range,
        disconnect.signal,
      );
      if (!(file.Body instanceof Readable)) throw new BadGatewayException();
      if (file.ContentRange) res.set('Content-Range', file.ContentRange);
      this.setFileHeaders(res, file);
      res.status(file.ContentRange ? 206 : 200);
      await pipeline(file.Body, res, { signal: disconnect.signal });
    } catch (error) {
      if (res.destroyed) return;
      if (error instanceof S3ServiceException) {
        const status = error.$metadata.httpStatusCode;
        if (status === 404 || status === 412) throw new NotFoundException();
        if (status === 416) {
          res.set('Accept-Ranges', 'bytes');
          const metadata = await this.storage
            .getFileMetadata(app.s3Key, etag)
            .catch(() => null);
          if (metadata?.ContentLength !== undefined) {
            res.set('Content-Range', `bytes */${metadata.ContentLength}`);
          }
          throw new HttpException('Range not satisfiable', 416);
        }
      }
      throw new BadGatewayException('IPA storage unavailable');
    }
  }

  private setFileHeaders(
    res: Response,
    file: { ContentLength?: number; ETag?: string },
  ) {
    res.set({
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=0, s-maxage=86400, must-revalidate',
      'Content-Type': 'application/octet-stream',
    });
    if (file.ContentLength !== undefined) {
      res.set('Content-Length', String(file.ContentLength));
    }
    if (file.ETag) res.set('ETag', file.ETag);
  }
}
