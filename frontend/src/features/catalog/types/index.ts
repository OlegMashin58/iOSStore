import type { AppCategory } from '@entities/apps/types/apps.types'

export interface ICatalogApps {
  id: string
  icon: string
  secondaryIcon?: string
  name: string
  type: string
  categories?: AppCategory[]
}
