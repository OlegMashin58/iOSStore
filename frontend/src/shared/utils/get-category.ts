import type { AppCategory } from '@entities/apps/types/apps.types'

export const getCategory = (category: AppCategory): string => {
  switch (category) {
    case 'finances':
      return 'Финансы'
    case 'media':
      return ''
    case 'utilities':
      return 'Утилиты'
    case 'social':
      return 'Социальные сети'
    case 'purchases':
      return 'Покупки'
    default:
      return ''
  }
}
