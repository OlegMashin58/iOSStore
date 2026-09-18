import type { ReactNode } from 'react'
import { RightArrowIcon } from '@assets/icons'
import { Text } from '@shared/ui'

import styles from './linkButton.module.less'

interface ILinkButtonProps {
  link: string
  icon: ReactNode
  gradient: string
  socialName: string
  description: string
}

export const LinkButton = ({
  link,
  icon,
  gradient,
  socialName,
  description,
}: ILinkButtonProps) => {
  return (
    <a
      className={styles.linkButtonContainer}
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      style={{ background: gradient }}
    >
      <div className={styles.mainInfo}>
        <div className={styles.iconBox}>{icon}</div>

        <div className={styles.textBox}>
          <Text
            className={styles.socialName}
            text={socialName}
            variant="subtitle"
          />
          <Text
            className={styles.description}
            text={description}
            variant="caption"
          />
        </div>
      </div>

      <div className={styles.arrowBox}>
        <RightArrowIcon />
      </div>
    </a>
  )
}
