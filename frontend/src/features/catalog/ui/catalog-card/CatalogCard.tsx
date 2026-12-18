import { Text } from '@shared/ui'
import { SuccessIcon } from '@assets/icons'
import { AppIcon } from '@entities/apps/ui/app-icon/AppIcon'

import styles from './catalogCard.module.less'
import classNames from 'classnames'

interface ICatalogCardProps {
  id: string
  icon: string
  secondaryIcon?: string
  name: string
  type: string
  selected: boolean
  onToggle: (id: string) => void
}

export const CatalogCard = ({
  id,
  icon,
  secondaryIcon,
  name,
  type,
  selected,
  // onToggle,
}: ICatalogCardProps) => {
  return (
    <div
      className={classNames(styles.catalogCard, {
        [styles.selected]: selected,
      })}
      id={id}
      // onClick={() => onToggle(id)}
    >
      <AppIcon
        icon={icon}
        secondaryIcon={secondaryIcon}
        size={70}
        className={styles.logoIcon}
      />
      <div className={styles.textContainer}>
        <Text variant="head" text={name} />
        {type && <Text variant="small" text={type} />}
      </div>

      {selected && <SuccessIcon className={styles.selectedIcon} />}
    </div>
  )
}
