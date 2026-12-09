import { useApps } from '@entities/apps/hooks'
import { useMemo } from 'react'

export const useTableData = (includeHidden: boolean) => {
  const { data, isLoading, isError } = useApps(includeHidden)
  const apps = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [data],
  )

  return { apps, isLoading, isError }
}
