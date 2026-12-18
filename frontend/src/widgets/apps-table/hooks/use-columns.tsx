import { DeleteIcon, EditIcon } from '@assets/icons'
import type { IApp } from '@entities/apps/types/apps.types'
import { AppIcon } from '@entities/apps/ui/app-icon/AppIcon'
import { getAppName } from '@entities/apps/utils/app-name'
import { getAppIconUrl, getCategory } from '@shared/utils'
import { type TableColumnsType } from 'antd'
import type { ReactNode } from 'react'
import { AppDragHandle } from '../SortableAppRow'

import styles from '../appsTable.module.less'

interface IUseColumnsParams {
  onEdit: (app: IApp) => void
  onDelete: (app: IApp) => void
  renderVisibility?: (app: IApp) => ReactNode
}

export const useColumns = ({
  onEdit,
  onDelete,
  renderVisibility,
}: IUseColumnsParams) => {
  const columns: TableColumnsType<IApp> = [
    {
      key: 'reorder',
      width: 48,
      align: 'center',
      render: (_, app) => <AppDragHandle name={app.name} />,
    },
    {
      title: 'Лого',
      dataIndex: 'icon',
      key: 'icon',
      render: (_, app) => (
        <AppIcon
          icon={getAppIconUrl(app.icon)}
          secondaryIcon={
            app.secondaryIcon ? getAppIconUrl(app.secondaryIcon) : undefined
          }
          size={32}
          className={styles.appIcon}
        />
      ),
      width: 64,
    },
    {
      title: 'Название',
      dataIndex: 'name',
      key: 'name',
      render: (_, app) => getAppName(app),
    },
    {
      title: 'В каталоге',
      key: 'visibility',
      align: 'center',
      width: 110,
      hidden: !renderVisibility,
      render: (_, app) => renderVisibility?.(app),
    },
    {
      title: 'Категории',
      key: 'categories',
      render: (_, app) => getCategory(app) || '—',
      width: 150,
    },
    {
      title: 'Цена',
      dataIndex: 'price',
      key: 'price',
      render: (_, app) => (app.price ? `${app.price} р.` : '-'),
    },
    {
      title: 'bundleId',
      dataIndex: 'bundleIdentifier',
      key: 'bundleId',
      // render: (_, app) => (app.price ? `${app.price} р.` : '-'),
    },
    {
      title: 'bundleVersion',
      dataIndex: 'bundleVersion',
      key: 'bundleVersion',
      // render: (_, app) => (app.price ? `${app.price} р.` : '-'),
    },
    {
      title: 's3key',
      dataIndex: 's3Key',
      key: 's3key',
      // render: (_, app) => (app.price ? `${app.price} р.` : '-'),
    },
    {
      title: '',
      key: 'edit',
      width: 20,
      render: (_, app) => (
        // <div className={styles.actions}>
        <button
          type="button"
          className={styles.actionButton}
          onClick={() => onEdit(app)}
          aria-label="Редактировать"
        >
          <EditIcon />
        </button>
        // </div>
      ),
    },
    {
      title: '',
      key: 'delete',
      width: 20,
      render: (_, app) => (
        <button
          type="button"
          className={styles.actionButton}
          onClick={() => onDelete(app)}
          aria-label="Удалить"
        >
          <DeleteIcon />
        </button>
      ),
    },
  ]

  return { columns }
}
