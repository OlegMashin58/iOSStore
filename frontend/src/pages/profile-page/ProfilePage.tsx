import { Text } from '@shared/ui'
import styles from './profilePage.module.less'

export const ProfilePage = () => {
  return (
    <div className={styles.profilePage}>
      <Text variant="hero" text={'Личные данные'} />

      {/* <HeaderProfile user={}/> */}
    </div>
  )
}
