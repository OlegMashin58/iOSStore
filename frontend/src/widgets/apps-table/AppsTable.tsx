import { Table, message } from 'antd'
import { useState } from 'react'
import { useTableData, useColumns } from './hooks'
import { GenerateDownloadLinkButton } from '@features/apps/ui/generate-download-link-button/GenerateDowloadLinkButton'
import { ConfirmationModal, Text } from '@shared/ui'
import { CreateAppModal } from '@widgets/create-app-modal/CreateAppModal'
import { useDeleteApp } from '@features/apps/hooks'
import type { IApp } from '@entities/apps/types/apps.types'

import styles from './appsTable.module.less'

export const AppsTable = () => {
  const { apps } = useTableData()
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])
  const [editingApp, setEditingApp] = useState<IApp | null>(null)
  const [appToDelete, setAppToDelete] = useState<IApp | null>(null)
  const { mutate: removeApp, isPending: isDeleting } = useDeleteApp()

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
        setSelectedRowKeys((prev) =>
          prev.filter((id) => id !== appToDelete.id),
        )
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
        <GenerateDownloadLinkButton appIds={selectedRowKeys} />
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={apps}
        pagination={false}
        bordered
        tableLayout="auto"
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys.map(String)),
        }}
      />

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
