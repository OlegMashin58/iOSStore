import { Text } from '@shared/ui'
import type { ReactNode } from 'react'

import styles from './heroBenefit.module.less'

interface IHeroBenefitProps {
  icon: ReactNode
  title: string
  description: string
}

export const HeroBenefit = ({
  icon,
  title,
  description,
}: IHeroBenefitProps) => {
  return (
    <div className={styles.heroBenefits}>
      <div className={styles.benefitIcon}>{icon}</div>

      <div className={styles.textContainer}>
        <Text text={title} variant="title" />
        <Text text={description} variant="normal" />
      </div>
    </div>
  )
}
