import type { IApp } from '@entities/apps/types/apps.types'

const getLegacyCategory = (category: IApp['category']): string => {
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

export const getCategory = ({
  categories,
  category,
}: Pick<IApp, 'categories' | 'category'>) =>
  categories?.length
    ? categories.map(({ name }) => name).join(', ')
    : getLegacyCategory(category)
