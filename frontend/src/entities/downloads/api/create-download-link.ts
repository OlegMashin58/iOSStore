import { api } from '@shared/api/client'
import type { ICreateDownloadLinkResponse } from '../types/downloads.types'

export const createDownloadLink = async (
  appIds: string[],
): Promise<ICreateDownloadLinkResponse> => {
  const { data } = await api.post<ICreateDownloadLinkResponse>(
    '/download-links',
    { appIds },
  )

  return data
}
