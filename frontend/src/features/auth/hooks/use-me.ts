import { useQuery } from '@tanstack/react-query'
import { getMe } from '../api/auth.api'
import { getAccessToken } from '@shared/api/client'

export const useMe = () => {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: getMe,
    retry: false,
    enabled: Boolean(getAccessToken()),
  })
}
