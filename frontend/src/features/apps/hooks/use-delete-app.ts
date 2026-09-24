import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteApp } from '../api'
import { appsQueryKey } from '@entities/apps/api/apps.query'

export const useDeleteApp = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteApp,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: appsQueryKey,
      })
    },
  })
}
