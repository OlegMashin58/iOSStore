import { useQuery } from '@tanstack/react-query'
import { getApps } from '../api/get-apps'
import { adminAppsQueryKey, appsQueryKey } from '../api/apps.query'

export const useApps = (includeHidden = false) => {
  return useQuery({
    queryKey: includeHidden ? adminAppsQueryKey : appsQueryKey,
    queryFn: () => getApps(includeHidden),
  })
}
