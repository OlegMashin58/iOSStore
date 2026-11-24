import { Drawer } from 'antd'
import type { ReactNode } from 'react'

import styles from './menuDrawer.module.less'

interface MenuDrawerProps {
  open: boolean
  onClose: () => void
  child: ReactNode
}

export const MenuDrawer = ({ open, onClose, child }: MenuDrawerProps) => {
  return (
    <Drawer
      title="Меню сайта"
      open={open}
      onClose={onClose}
      size="min(360px, 100vw)"
    >
      <div className={styles.menuContainer}>{child}</div>
    </Drawer>
  )
}
