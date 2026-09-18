import { MaxIcon, TgIcon, VkIcon } from '@assets/icons'
import type { IContacts, IPhones } from './types'

export const CONTACT_BUTTONS: IContacts[] = [
  {
    key: 'vk',
    icon: <VkIcon />,
    link: 'https://vk.ru/olegmashin58',
    color: '#0077FF',
    gradient: 'linear-gradient(135deg, #3D93FF 0%, #0B62E0 100%)',
    socialName: 'ВКонтакте',
    description: 'Перейти в мой профиль',
  },
  {
    key: 'max',
    icon: <MaxIcon />,
    link: 'https://max.ru/u/f9LHodD0cOI2P19ALovD5fDlWG-zjReTd44JK7T-wozoljE25scsJoJ_9jA',
    color: '#6C5CE7',
    gradient: 'linear-gradient(135deg, #8B6CFF 0%, #4A55E8 100%)',
    socialName: 'MAX',
    description: 'Написать мне',
  },
  {
    key: 'tg',
    icon: <TgIcon />,
    link: 'https://t.me/olegmashinosinit',
    color: '#2AABEE',
    gradient: 'linear-gradient(135deg, #4FC3F7 0%, #1E88E5 100%)',
    socialName: 'Telegram',
    description: 'Написать мне',
  },
]

export const PHONE_OPTIONS: IPhones[] = [
  {
    id: 'main',
    number: '+7 (937) 428-64-97',
    label: 'Основной номер',
  },
  {
    id: 'additional',
    number: '+7 (986) 732-32-17',
    label: 'Дополнительный номер',
  },
]
