import type { ReactNode } from 'react'

export interface IContacts {
  key: string
  icon: ReactNode
  link: string
  color: string
  gradient: string
  socialName: string
  description: string
}

export interface IPhones {
  id: string
  number: string
  label: string
}
