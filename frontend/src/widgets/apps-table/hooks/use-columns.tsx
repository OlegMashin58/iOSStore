import { DeleteIcon } from '@assets/icons'
import type { IApp } from '@entities/apps/types/apps.types'
import { GenerateDownloadLinkButton } from '@features/apps/ui/generate-download-link-button/GenerateDowloadLinkButton'
import { getCategory } from '@shared/utils'
import { Image, type TableColumnsType } from 'antd'

export const useColumns = () => {
  const columns: TableColumnsType<IApp> = [
    {
      title: 'Изображение',
      dataIndex: 'icon',
      key: 'icon',
      render: (_, app) => (
        <Image
          src={app.icon}
          preview={false}
          width={32}
          height={32}
          style={{ objectFit: 'contain' }}
        />
      ),
      width: 20,
    },
    {
      title: 'Название',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Категория',
      dataIndex: 'category',
      key: 'category',
      render: (_, app) => getCategory(app.category),
      width: 150,
    },
    {
      title: 'Цена',
      dataIndex: 'price',
      key: 'price',
      render: (_, app) => (app.price ? `${app.price} р.` : '-'),
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
    },

    {
      title: 'Ссылка',
      dataIndex: '',
      key: 'linkButton',
      render: (_, app) => <GenerateDownloadLinkButton appId={app.id} />,
      width: 200,
    },
    {
      title: '',
      dataIndex: '',
      key: 'x',
      render: () => <DeleteIcon />,
      width: 40,
    },
  ]

  return { columns }
}
