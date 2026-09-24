import type { ReactNode } from 'react'

export interface IBenefits {
  icon: ReactNode
  title: string
  description: string
}

export interface IHowWorkStep {
  count: string
  title: string
  description: string
  image: string
}
