import { Text } from '@shared/ui'

import styles from './stepCard.module.less'

interface StepCardProps {
  count: string
  title: string
  description: string
  image: string
}

export const StepCard = ({
  count,
  title,
  description,
  image,
}: StepCardProps) => {
  return (
    <article className={styles.stepCard}>
      <span className={styles.count}>
        <Text text={count} variant="subtitle" className={styles.countText} />
      </span>
      <Text className={styles.title} text={title} variant="title" />
      <Text
        className={styles.description}
        text={description}
        variant="normal"
      />
      <img className={styles.image} src={image} alt="" />
    </article>
  )
}
