import { Button, Checkbox, Empty, Spin, Table, message } from 'antd'
import { useState } from 'react'
import { useTableData, useColumns } from './hooks'
import { GenerateDownloadLinkButton } from '@features/apps/ui/generate-download-link-button/GenerateDowloadLinkButton'
import { ConfirmationModal, Text } from '@shared/ui'
import { CreateAppModal } from '@widgets/create-app-modal/CreateAppModal'
import { useDeleteApp } from '@features/apps/hooks'
import type { IApp } from '@entities/apps/types/apps.types'
import { getAppIconUrl, getCategory } from '@shared/utils'

import styles from './appsTable.module.less'

export const AppsTable = () => {
  const { apps, isLoading, isError } = useTableData()
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])
  const [editingApp, setEditingApp] = useState<IApp | null>(null)
  const [appToDelete, setAppToDelete] = useState<IApp | null>(null)
  const { mutate: removeApp, isPending: isDeleting } = useDeleteApp()
  const selectedIds = new Set(selectedRowKeys)
  const selectedCount = apps.filter((app) => selectedIds.has(app.id)).length

  const { columns } = useColumns({
    onEdit: setEditingApp,
    onDelete: setAppToDelete,
  })

  const handleConfirmDelete = () => {
    if (!appToDelete) {
      return
    }

    removeApp(appToDelete.id, {
      onSuccess: () => {
        setSelectedRowKeys((prev) => prev.filter((id) => id !== appToDelete.id))
        setAppToDelete(null)
        message.success('Приложение удалено')
      },
      onError: () => {
        message.error('Не удалось удалить приложение')
      },
    })
  }

  return (
    <div className={styles.appsTable}>
      <div className={styles.toolbar}>
        <Text
          variant="normal"
          text={
            selectedRowKeys.length
              ? `Выбрано: ${selectedRowKeys.length}`
              : 'Выберите приложения, чтобы создать ссылку'
          }
        />
        <div className={styles.linkButton}>
          <GenerateDownloadLinkButton appIds={selectedRowKeys} />
        </div>
      </div>

      <div className={styles.tableContainer}>
        <div className={styles.desktopTable}>
          <Table
            rowKey="id"
            columns={columns}
            dataSource={apps}
            pagination={false}
            bordered
            loading={isLoading}
            locale={{
              emptyText: isError
                ? 'Не удалось загрузить приложения'
                : 'Нет приложений',
            }}
            tableLayout="auto"
            rowSelection={{
              selectedRowKeys,
              onChange: (keys) => setSelectedRowKeys(keys.map(String)),
            }}
          />
        </div>

        <div className={styles.mobileList}>
          <Spin spinning={isLoading}>
            {!isLoading && apps.length === 0 && (
              <Empty
                description={
                  isError ? 'Не удалось загрузить приложения' : 'Нет приложений'
                }
              />
            )}
            {apps.length > 0 && (
              <>
                <Checkbox
                  className={styles.selectAll}
                  checked={selectedCount === apps.length}
                  indeterminate={
                    selectedCount > 0 && selectedCount < apps.length
                  }
                  onChange={({ target: { checked } }) =>
                    setSelectedRowKeys(checked ? apps.map((app) => app.id) : [])
                  }
                >
                  Выбрать все
                </Checkbox>
                <ul className={styles.cards}>
                  {apps.map((app) => (
                    <li key={app.id} className={styles.card}>
                      <Checkbox
                        className={styles.cardSelection}
                        checked={selectedIds.has(app.id)}
                        onChange={({ target: { checked } }) =>
                          setSelectedRowKeys((keys) =>
                            checked
                              ? [...keys, app.id]
                              : keys.filter((id) => id !== app.id),
                          )
                        }
                      >
                        <span className={styles.cardHeading}>
                          <img
                            src={getAppIconUrl(app.icon)}
                            alt=""
                            width={40}
                            height={40}
                            className={styles.appIcon}
                          />
                          <span>
                            <strong>{app.name}</strong>
                            <span className={styles.cardMeta}>
                              {getCategory(app.category)}
                              {app.price ? ` · ${app.price} р.` : ''}
                            </span>
                          </span>
                        </span>
                      </Checkbox>
                      <details className={styles.details}>
                        <summary>Технические данные</summary>
                        <dl>
                          <dt>Bundle ID</dt>
                          <dd>{app.bundleIdentifier || '—'}</dd>
                          <dt>Версия</dt>
                          <dd>{app.bundleVersion || '—'}</dd>
                          <dt>Ключ S3</dt>
                          <dd>{app.s3Key || '—'}</dd>
                        </dl>
                      </details>
                      <div className={styles.cardActions}>
                        <Button onClick={() => setEditingApp(app)}>
                          Редактировать
                        </Button>
                        <Button danger onClick={() => setAppToDelete(app)}>
                          Удалить
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Spin>
        </div>
      </div>

      <CreateAppModal
        open={Boolean(editingApp)}
        app={editingApp}
        onCancel={() => setEditingApp(null)}
      />

      <ConfirmationModal
        open={Boolean(appToDelete)}
        title={`Удалить «${appToDelete?.name ?? ''}»?`}
        confirmText="Удалить"
        confirmLoading={isDeleting}
        onCancel={() => setAppToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
