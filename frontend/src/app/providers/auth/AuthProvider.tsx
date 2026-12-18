import { createContext, useContext } from 'react'
import { useMe } from '@features/auth/hooks/use-me'
import type { IUser } from '@entities/users/types/users.types'
import { getAccessToken } from '@shared/api/client'

interface IAuthContext {
  user: IUser | null
  isAuth: boolean
  isLoading: boolean
  isAdmin: boolean
}

const AuthContext = createContext<IAuthContext | null>(null)

interface IAuthProviderProps {
  children: React.ReactNode
}

export const AuthProvider = ({ children }: IAuthProviderProps) => {
  const { data, isPending } = useMe()

  const user = data ?? null
  const hasToken = Boolean(getAccessToken())

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuth: Boolean(user),
        isLoading: hasToken && isPending,
        isAdmin: Boolean(user?.isAdmin),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
