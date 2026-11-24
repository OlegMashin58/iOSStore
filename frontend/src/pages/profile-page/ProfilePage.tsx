import { useAuth } from '@app/providers'
import { ProfileIcon } from '@assets/icons'
import { Text } from '@shared/ui'
import { Avatar } from 'antd'

import styles from './profilePage.module.less'

export const ProfilePage = () => {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  return (
    <div className={styles.profilePage}>
      <Text
        as="h1"
        variant="hero"
        className={styles.heading}
        text="Личные данные"
      />
      <div className={styles.identity}>
        <Avatar
          size={56}
          src={user.photo || undefined}
          icon={<ProfileIcon stroke="#8f6247" />}
          className={styles.avatar}
        />
        <Text
          as="p"
          variant="title"
          text={
            [user.name, user.surname].filter(Boolean).join(' ') || user.email
          }
        />
      </div>
      <dl className={styles.fields}>
        <div>
          <dt>Электронная почта</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Телефон</dt>
          <dd>{user.phone || 'Не указан'}</dd>
        </div>
        <div>
          <dt>ID пользователя</dt>
          <dd>{user.id}</dd>
        </div>
      </dl>
    </div>
  )
}
