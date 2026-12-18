import type { UploadFile } from 'antd'

export interface ICreateApp {
  name: string
  alternateName?: string
  descriptionMarkdown?: string
  categoryIds?: string[]
  price?: number
  icon?: UploadFile[]
  secondaryIcon?: UploadFile[]
  s3Key: string
  bundleIdentifier: string
  bundleVersion: string
  appVersion?: string
  minimumIosVersion?: string
}
