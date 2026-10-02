import { Button, Text } from '@shared/ui'
import { useNavigate } from 'react-router-dom'
import { PlayIcon, RightArrowIcon } from '@assets/icons'
import { heroBlockIphone } from '@assets/images'

import styles from './mainPageHero.module.less'

const TEXTS = {
  EYEBROW: 'Приложения для вашего iPhone',
  TITLE: (
    <>
      Установка приложений
      <br />
      на iPhone
    </>
  ),
  DESCRIPTION:
    'Официальные приложения, которые вы давно искали. Помогу установить удаленные приложения на ваш iPhone. Установка происходит дистанционно.',
  CATALOG: 'Перейти в каталог',
  HOW_IT_WORKS: 'Как это работает',
  IMAGE_ALT: 'iPhone с приложениями, которые недоступны в App Store',
}

export const MainPageHero = () => {
  const navigate = useNavigate()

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
            <Text
              variant="hero"
              className={styles.title}
              text={TEXTS.TITLE}
              as="h1"
            />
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
    </div>
  )
}
