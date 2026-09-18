import { Button, Text } from '@shared/ui'
import { HeroBenefit } from '../hero-benefit/HeroBenefit'
import { BENEFITS_OPTIONS } from '@features/main-page/constants'
import { useNavigate } from 'react-router-dom'
import { PlayIcon, RightArrowIcon } from '@assets/icons'
import { heroBlockIphone } from '@assets/images'

import styles from './mainPageHero.module.less'

const TEXTS = {
  EYEBROW: 'Приложения для вашего iPhone',
  TITLE: (
    <>
      Любимые приложения
      <br />
      без ограничений
    </>
  ),
  DESCRIPTION:
    'Официальные приложения, которые вы давно искали. Быстрая оплата через СБП, удобная доставка и поддержка на каждом этапе.',
  CATALOG: 'Перейти в каталог',
  HOW_IT_WORKS: 'Как это работает',
  IMAGE_ALT: 'iPhone с приложениями, которые недоступны в App Store',
}

export const MainPageHero = () => {
  const navigate = useNavigate()

  const renderBenefits = () => {
    return BENEFITS_OPTIONS.map((benefit, index) => (
      <HeroBenefit
        key={`${benefit.title}-${index}`}
        icon={benefit.icon}
        title={benefit.title}
        description={benefit.description}
      />
    ))
  }

  return (
    <div className={styles.mainPageHero}>
      <div className={styles.heroContent}>
        <div className={styles.textColumn}>
          <div className={styles.textContainer}>
            <Text
              variant="caption"
              className={styles.eyebrow}
              text={TEXTS.EYEBROW}
            />
            <Text variant="hero" className={styles.title} text={TEXTS.TITLE} />
            <Text
              variant="normal"
              className={styles.description}
              text={TEXTS.DESCRIPTION}
            />
          </div>

          <div className={styles.buttonsContainer}>
            <Button
              view="primary"
              className={styles.heroButton}
              onClick={() => navigate('/catalog')}
              icon={<RightArrowIcon width="16" height="16" />}
              iconPlacement="end"
            >
              {TEXTS.CATALOG}
            </Button>
            <Button
              view="white"
              className={styles.heroButton}
              onClick={() => navigate('/guide')}
              icon={<PlayIcon />}
              iconPlacement="start"
            >
              {TEXTS.HOW_IT_WORKS}
            </Button>
          </div>
        </div>

        <div className={styles.imageContainer}>
          <img
            src={heroBlockIphone}
            alt={TEXTS.IMAGE_ALT}
            className={styles.heroImage}
          />
        </div>
      </div>

      <div className={styles.benefitsContainer}>{renderBenefits()}</div>
    </div>
  )
}
