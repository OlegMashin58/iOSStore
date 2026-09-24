import { api } from '@shared/api/client'

export const deleteApp = async (id: string): Promise<void> => {
  await api.delete(`/apps/${id}`)
}
