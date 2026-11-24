import { Link } from 'react-router-dom'
import { Text } from '@shared/ui'
import { MenuItem } from '@shared/ui/menu-item/MenuItem'
import { MENU_OPTIONS, TEXTS } from './config/consts'
import { AuthActions } from '@features/auth/ui'
import { useState } from 'react'
import { AuthModal } from '@widgets/auth-modal/AuthModal'
import { MenuIcon } from '@assets/icons/menu-icon'

import styles from './header.module.less'
import { MenuDrawer } from './ui'

export const Header = () => {
  const [openAuthModal, setIsOpenAuthModal] = useState(false)
  const [openMenuDrawer, setIsOpenMenuDrawer] = useState(false)

  const handleOpenAuthModal = () => setIsOpenAuthModal(true)
  const handleCancelAuthModal = () => setIsOpenAuthModal(false)

  const handleOpenMenuDrawer = () => setIsOpenMenuDrawer(true)
  const handleCloseMenuDrawer = () => setIsOpenMenuDrawer(false)

  const getMenuItems = (onClick?: () => void) => {
    return MENU_OPTIONS.map((item) => (
      <MenuItem path={item.path} key={item.key} onClick={onClick}>
        {item.name}
      </MenuItem>
    ))
  }

  return (
    <header className={styles.headerContainer}>
      <Link className={styles.nameContainer} to="/">
        <Text variant="title" text={TEXTS.SITE_NAME} className={styles.name} />
        <Text
          variant="caption"
          text={TEXTS.DESCRIPTION}
          className={styles.description}
        />
      </Link>

      <div className={styles.menu}>{getMenuItems()}</div>

      <div className={styles.actionContainer}>
        <AuthActions onClick={handleOpenAuthModal} />

        <button
          type="button"
          onClick={handleOpenMenuDrawer}
          className={styles.menuBurger}
          aria-label="Открыть меню сайта"
          aria-expanded={openMenuDrawer}
        >
          <MenuIcon />
        </button>
      </div>

      <MenuDrawer
        open={openMenuDrawer}
        onClose={handleCloseMenuDrawer}
        child={getMenuItems(handleCloseMenuDrawer)}
      />

      <AuthModal open={openAuthModal} onCancel={handleCancelAuthModal} />
    </header>
  )
}
