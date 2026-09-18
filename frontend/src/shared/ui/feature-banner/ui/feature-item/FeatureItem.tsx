import { Text } from '@shared/ui'
import type { ReactNode } from 'react'

import styles from './feautureItem.module.less'

interface IFeatureItemProps {
  icon: ReactNode
  title: string
  description: string
}

export const FeatureItem = ({
  icon,
  title,
  description,
}: IFeatureItemProps) => {
  return (
    <div className={styles.feautreItemContainer}>
      <div className={styles.iconContainer}>{icon}</div>

      <div className={styles.textContainer}>
        <Text text={title} variant="subtitle" />
        <Text text={description} variant="normal" />
      </div>
    </div>
  )
}
