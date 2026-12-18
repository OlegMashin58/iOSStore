import type { IApp } from '@entities/apps/types/apps.types'

export type IDownloadApp = Pick<
  IApp,
  | 'id'
  | 'name'
  | 'alternateName'
  | 'descriptionMarkdown'
  | 'icon'
  | 'secondaryIcon'
  | 'category'
  | 'categories'
> & {
  version: string | null
  minimumIosVersion: string | null
  sizeBytes: number | null
}

export interface IDownloadInfo {
  apps: IDownloadApp[]
  expiresAt: string
}

export interface ICreateDownloadLinkResponse {
  token: string
  url: string
  expiresAt: string
}
