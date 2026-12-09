import { useApps } from '@entities/apps/hooks'
import { useMemo } from 'react'

export const useTableData = () => {
  const { data, isLoading, isError } = useApps()
  const apps = useMemo(
    () =>
      [...(data ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [data],
  )

  return { apps, isLoading, isError }
}
