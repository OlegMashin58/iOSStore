import { ContactBanner } from '@widgets'
import { HowWorkBlock, MainPageHero } from '@features/main-page/ui'
import { FeatureBanner } from '@shared/ui'

import styles from './mainPage.module.less'

export const MainPage = () => {
  return (
    <div className={styles.mainPageContainer}>
      <MainPageHero />

      <div className={styles.mainContent}>
        <HowWorkBlock />
        <FeatureBanner />
        <ContactBanner />
      </div>
    </div>
  )
}
