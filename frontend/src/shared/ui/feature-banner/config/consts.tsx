import {
  HeadphonesIcon,
  SecurityIcon,
  SmartphoneIcon,
  SpeedIcon,
} from '@assets/icons'
import type { IFeatureOptions } from './types'

export const FEATURE_OPTIONS: IFeatureOptions[] = [
  {
    id: 'secure',
    icon: <SecurityIcon />,
    title: '100% безопасность',
    description:
      'Проверенные приложения, оригинальные приложения, не jeilbreak',
    // и надёжная оплата через СБП
  },
  {
    id: 'speed',
    icon: <SpeedIcon />,
    title: 'Моментальная доставка',
    description: 'Вы получите ссылки на скачивание в течение нескольких минут',
  },
  {
    id: 'help',
    icon: <HeadphonesIcon />,
    title: 'Поддержка 24/7',
    description: 'Я всегда на связи и готов помочь с любыми вопросами',
  },
  {
    id: 'phones',
    icon: <SmartphoneIcon />,
    title: 'Для всех устройств',
    description: 'Работает на всех устройствах iOS разных версий',
  },
]
