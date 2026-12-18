export type LegacyAppCategory =
  'social' | 'finances' | 'utilities' | 'purchases' | 'media'

export interface AppCategory {
  id: string
  name: string
}

export interface IApp {
  id: string
  name: string
  alternateName?: string | null
  descriptionMarkdown?: string | null
  icon: string
  secondaryIcon?: string | null
  category: LegacyAppCategory | null
  categories?: AppCategory[]
  price: number
  createdAt: string
  updatedAt: string
  sortOrder?: number | null
  isVisible?: boolean
  s3Key: string
  bundleIdentifier: string
  bundleVersion: string
  appVersion?: string | null
  minimumIosVersion?: string | null
}
