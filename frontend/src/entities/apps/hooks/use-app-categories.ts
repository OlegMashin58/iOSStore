import { useQuery } from '@tanstack/react-query'
import { api } from '@shared/api/client'
import type { AppCategory } from '../types/apps.types'

export const appCategoriesQueryKey = ['app-categories'] as const

export const useAppCategories = (enabled = true) =>
  useQuery({
    queryKey: appCategoriesQueryKey,
    queryFn: async () =>
      (await api.get<AppCategory[]>('/apps/categories')).data,
    enabled,
  })
