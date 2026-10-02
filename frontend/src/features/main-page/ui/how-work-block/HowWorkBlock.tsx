import { Text } from '@shared/ui'
import { StepCard } from './ui/step-card/StepCard'
import { HOW_WORK_STEPS, HOW_WORK_TEXTS } from './constants'
import { StepArrow } from './ui'

import styles from './howWorkBlock.module.less'

export const HowWorkBlock = () => {
  return (
    <section className={styles.howWorkBlock}>
      <div className={styles.header}>
        <Text
          className={styles.eyebrow}
          text={HOW_WORK_TEXTS.EYEBROW}
          variant="caption"
        />
        <Text
          className={styles.title}
          text={HOW_WORK_TEXTS.TITLE}
          variant="hero"
          as="h2"
        />
        <Text
          className={styles.description}
          text={HOW_WORK_TEXTS.DESCRIPTION}
          variant="normal"
        />
      </div>

      <div className={styles.steps}>
        {HOW_WORK_STEPS.map((step, index) => (
          <div className={styles.stepItem} key={step.count}>
            {index > 0 && <StepArrow />}
            <StepCard
              count={step.count}
              title={step.title}
              description={step.description}
              image={step.image}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
