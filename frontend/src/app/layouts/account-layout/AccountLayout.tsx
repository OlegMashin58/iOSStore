import { NavLink, Outlet } from 'react-router-dom'
import { KeyOutlined, SettingOutlined } from '@ant-design/icons'
import { AppsIcon, ProfileIcon } from '@assets/icons'
import { useAuth } from '@app/providers'
import { Footer, Header } from '@widgets/index'

import styles from './accountLayout.module.less'

export const AccountLayout = () => {
  const { isAdmin } = useAuth()

  return (
    <div className={styles.accountLayout}>
      <Header />
      <div className={styles.content}>
        <nav className={styles.menuPanel} aria-label="Разделы личного кабинета">
          <NavLink to="/account/profile" className={styles.menuItem}>
            <ProfileIcon stroke="#a97858" />
            <span>Личные данные</span>
          </NavLink>
          {isAdmin && (
            <>
              <NavLink to="/account/apps" className={styles.menuItem}>
                <AppsIcon stroke="#a97858" />
                <span>Приложения</span>
              </NavLink>
              <NavLink to="/account/accounts" className={styles.menuItem}>
                <KeyOutlined
                  className={styles.settingsIcon}
                  aria-hidden="true"
                />
                <span>Аккаунты</span>
              </NavLink>
              <NavLink to="/account/settings" className={styles.menuItem}>
                <SettingOutlined
                  className={styles.settingsIcon}
                  aria-hidden="true"
                />
                <span>Настройки</span>
              </NavLink>
            </>
          )}
        </nav>

        <main className={styles.contentPanel}>
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
  )
}
