import type { IApp } from '../types/apps.types'

export const getAppName = ({
  name,
  alternateName,
}: Pick<IApp, 'name' | 'alternateName'>) =>
  alternateName ? `${name} (${alternateName})` : name
