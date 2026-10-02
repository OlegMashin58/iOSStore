import step1 from './images/step1.png'
import step2 from './images/step2.png'
import step3 from './images/step3.png'
import step4 from './images/step4.png'
import type { IHowWorkStep } from '../../types'

export const HOW_WORK_TEXTS = {
  EYEBROW: 'Как это работает',
  TITLE: 'Всего 4 простых шага',
  DESCRIPTION:
    'Быстро, удобно и без лишних сложностей. Установите любимые приложения на свой iPhone всего за несколько минут.',
}

export const HOW_WORK_STEPS: IHowWorkStep[] = [
  {
    count: '01',
    title: 'Выбираете приложения',
    description:
      'Ознакомьтесь с каталогом и выберите нужные приложения для установки.',
    image: step1,
  },
  {
    count: '02',
    title: 'Получаете ссылки',
    description:
      'После выбора, напишите мне в личные сообщения, вы получите индивидуальные ссылки для скачивания.',
    image: step2,
  },
  {
    count: '03',
    title: 'Устанавливаете и оплачиваете',
    description:
      'Перейдите по ссылке и установите приложение на свой iPhone. После этого надо выполнить оплату.',
    image: step3,
  },
  {
    count: '04',
    title: 'Следуете инструкции',
    description:
      'После оплаты я вышлю вам инструкци. Действуете строго по ней, после этого ваши приложения будут работать.',
    image: step4,
  },
]
