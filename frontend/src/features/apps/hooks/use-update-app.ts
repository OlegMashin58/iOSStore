import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateApp } from '../api'
import { appsQueryKey } from '@entities/apps/api/apps.query'
import type { ICreateApp } from '../types/apps.types'

export const useUpdateApp = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, values }: { id: string; values: ICreateApp }) =>
      updateApp(id, values),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: appsQueryKey,
      })
    },
  })
}
