import { SpeedIcon, SecurityIcon, AppsIcon } from '@assets/icons'
import type { IBenefits } from '../types'

export const BENEFITS_OPTIONS: IBenefits[] = [
  {
    icon: <AppsIcon stroke="#fff" />,
    title: 'Безопасно',
    description: 'Только проверенные приложения',
  },
  {
    icon: <SpeedIcon />,
    title: 'Скорость',
    description: 'Быстрая установка',
  },
  {
    icon: <SecurityIcon />,
    title: 'Безопасно',
    description: 'Безопасная оплата через СБП',
  },
]
