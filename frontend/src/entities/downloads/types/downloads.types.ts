import type { IApp } from '@entities/apps/types/apps.types'

export type IDownloadApp = Pick<IApp, 'id' | 'name' | 'icon' | 'category'>

export interface IDownloadInfo {
  apps: IDownloadApp[]
  expiresAt: string
}

export interface ICreateDownloadLinkResponse {
  token: string
  url: string
  expiresAt: string
}
