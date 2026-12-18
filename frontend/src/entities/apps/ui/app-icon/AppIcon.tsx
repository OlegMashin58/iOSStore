import styles from './appIcon.module.less'

interface AppIconProps {
  icon: string
  secondaryIcon?: string | null
  size: number
  className?: string
}

export const AppIcon = ({
  icon,
  secondaryIcon,
  size,
  className,
}: AppIconProps) => (
  <span className={styles.icon} style={{ width: size, height: size }}>
    <img
      src={icon}
      className={className}
      width={size}
      height={size}
      alt=""
      draggable={false}
    />
    {secondaryIcon && (
      <img
        src={secondaryIcon}
        className={styles.secondaryIcon}
        alt=""
        draggable={false}
        onError={(event) => {
          event.currentTarget.hidden = true
        }}
        key={secondaryIcon}
      />
    )}
  </span>
)
