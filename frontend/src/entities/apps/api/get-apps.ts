import { api } from '@shared/api/client'
import type { IApp } from '../types/apps.types'

export const getApps = async (includeHidden = false): Promise<IApp[]> => {
  const { data } = await api.get<IApp[]>(
    includeHidden ? '/apps/admin' : '/apps',
  )

  return data
}
