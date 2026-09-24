import { steps } from '@features/guide-page/consts'
import { FeatureBanner, HeroBlock } from '@shared/ui'
import { StepItem } from '@features/guide-page/ui/stage-item/StepItem'

import styles from './guidePage.module.less'

export const GuidePage = () => {
  const renderSteps = () => {
    return steps.map((step) => (
      <StepItem
        step={step.id}
        title={step.title}
        description={step.description}
        image={step.image}
      />
    ))
  }

  return (
    <>
      <HeroBlock
        title={
          <p>
            Инструкция по установке <br /> приложения на iPhone
          </p>
        }
        description={
          'Следуйте пошаговой инструкции, чтобы установить приложение на ваш iPhone'
        }
      />
      <div className={styles.guidePageContainer}>
        <div className={styles.stepsContainer}>{renderSteps()}</div>
        <FeatureBanner />
      </div>
    </>
  )
}
