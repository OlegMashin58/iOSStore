import type { IApp } from '@entities/apps/types/apps.types'
import { getAppIconUrl, getCategory } from '@shared/utils'
import type { ICatalogApps } from '../types'

export const toCatalogApp = (app: IApp): ICatalogApps => ({
  id: app.id,
  icon: getAppIconUrl(app.icon),
  name: app.name,
  type: getCategory(app.category),
})
