import type { IApp } from '@entities/apps/types/apps.types'
import { getAppIconUrl, getCategory } from '@shared/utils'
import { getAppName } from '@entities/apps/utils/app-name'
import type { ICatalogApps } from '../types'

export const toCatalogApp = (app: IApp): ICatalogApps => {
  const type = getCategory(app)
  const categories = app.categories?.length
    ? app.categories
    : app.category && type
      ? [{ id: `legacy:${app.category}`, name: type }]
      : []

  return {
    id: app.id,
    icon: getAppIconUrl(app.icon),
    secondaryIcon: app.secondaryIcon
      ? getAppIconUrl(app.secondaryIcon)
      : undefined,
    name: getAppName(app),
    type,
    categories,
  }
}
