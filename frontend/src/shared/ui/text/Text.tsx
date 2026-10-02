import type { ReactNode } from 'react'

import styles from './text.module.less'
import classNames from 'classnames'

interface ITextProps {
  text: string | ReactNode
  variant:
    | 'normal'
    | 'hero'
    | 'caption'
    | 'head'
    | 'title'
    | 'menu'
    | 'subtitle'
    | 'small'
  className?: string
  as?: 'span' | 'h1' | 'h2' | 'p'
}

export const Text = ({
  text,
  variant,
  className,
  as: Component = 'span',
}: ITextProps) => {
  return (
    <Component
      className={classNames(styles.text, className, {
        [styles.normal]: variant === 'normal',
        [styles.hero]: variant === 'hero',
        [styles.caption]: variant === 'caption',
        [styles.head]: variant === 'head',
        [styles.title]: variant === 'title',
        [styles.menu]: variant === 'menu',
        [styles.subtitle]: variant === 'subtitle',
        [styles.small]: variant === 'small',
      })}
    >
      {text}
    </Component>
  )
}
