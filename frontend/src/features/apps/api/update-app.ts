import { api } from '@shared/api/client'
import { getAppFormData } from '../utils/apps.utils'
import type { ICreateApp } from '../types/apps.types'
import type { IApp } from '@entities/apps/types/apps.types'

export const updateApp = async (
  id: string,
  app: ICreateApp,
): Promise<IApp> => {
  const formData = getAppFormData(app)
  const { data } = await api.put<IApp>(`/apps/${id}`, formData)

  return data
}
