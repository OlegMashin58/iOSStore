import { ContactBanner } from '@widgets'
import { MainPageHero } from '@features/main-page/ui'

import styles from './mainPage.module.less'

export const MainPage = () => {
  return (
    <div className={styles.mainPageContainer}>
      <MainPageHero />4 простых шага
      {/* 1) регистрация с помощью вашего email
      2) выбирете приложения и оплатите товар
      3) получите ссылки на скачивание выбранных приложений
      4)  */}
      <ContactBanner />
    </div>
  )
}
