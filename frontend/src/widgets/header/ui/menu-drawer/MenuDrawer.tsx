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
    <Drawer open={open} onClose={onClose} size={'50%'}>
      <div className={styles.menuContainer}>{child}</div>
    </Drawer>
  )
}
