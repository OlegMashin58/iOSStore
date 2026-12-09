import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Checkbox, Empty, Spin, Table, message } from 'antd'
import { useState } from 'react'
import { useAuth } from '@app/providers/auth/AuthProvider'
import { appsQueryKey } from '@entities/apps/api/apps.query'
import { useTableData, useColumns } from './hooks'
import { GenerateDownloadLinkButton } from '@features/apps/ui/generate-download-link-button/GenerateDowloadLinkButton'
import { api } from '@shared/api/client'
import { Button, ConfirmationModal, Text } from '@shared/ui'
import { CreateAppModal } from '@widgets/create-app-modal/CreateAppModal'
import { useDeleteApp } from '@features/apps/hooks'
import type { IApp } from '@entities/apps/types/apps.types'
import { getAppIconUrl } from '@shared/utils'
import {
  SortableListRow,
  SortableTableRow,
  type SortableTableRowProps,
} from './SortableAppRow'

import styles from './appsTable.module.less'

export const AppsTable = () => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { apps, isLoading, isError } = useTableData()
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])
  const [editingApp, setEditingApp] = useState<IApp | null>(null)
  const [appToDelete, setAppToDelete] = useState<IApp | null>(null)
  const { mutate: removeApp, isPending: isDeleting } = useDeleteApp()
  const reorder = useMutation({
    mutationFn: (nextApps: IApp[]) =>
      api.put('/apps/order', { appIds: nextApps.map((app) => app.id) }),
    onSuccess: (_, nextApps) => {
      const positions = new Map(nextApps.map((app, index) => [app.id, index + 1]))
      queryClient.setQueryData<IApp[]>(appsQueryKey, (cachedApps) =>
        cachedApps?.map((app) => ({
          ...app,
          sortOrder: positions.get(app.id) ?? app.sortOrder,
        })),
      )
    },
    onError: () => message.error('Не удалось сохранить порядок приложений'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: appsQueryKey }),
  })
  const visibleApps = reorder.isPending ? reorder.variables : apps
  const availableIds = new Set(apps.map((app) => app.id))
  const selectedAppIds = selectedRowKeys.filter((id) => availableIds.has(id))
  const selectedIds = new Set(selectedAppIds)
  const selectedCount = selectedAppIds.length
  const canReorder =
    Boolean(user?.isAdmin) && apps.length > 1 && !reorder.isPending

  const { columns } = useColumns({
    onEdit: setEditingApp,
    onDelete: setAppToDelete,
  })

  const handleDragEnd = ({ canceled, operation: { source } }: DragEndEvent) => {
    if (canceled || !canReorder || !isSortable(source)) {
      return
    }

    const { initialIndex, index } = source
    if (initialIndex === index || apps[initialIndex]?.id !== source.id) {
      return
    }

    const nextApps = [...apps]
    const [movedApp] = nextApps.splice(initialIndex, 1)
    nextApps.splice(index, 0, movedApp)
    reorder.mutate(nextApps)
  }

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
            selectedCount
              ? `Выбрано: ${selectedCount}`
              : 'Выберите приложения, чтобы создать ссылку'
          }
        />
        <div className={styles.linkButton}>
          <GenerateDownloadLinkButton appIds={selectedAppIds} />
        </div>
      </div>

      {selectedCount > 0 && (
        <Button
          className={styles.resetSelection}
          view="white"
          onClick={() => setSelectedRowKeys([])}
        >
          Сбросить выбор
        </Button>
      )}

      <div className={styles.tableContainer}>
        <div className={styles.desktopTable}>
          <DragDropProvider onDragEnd={handleDragEnd}>
            <Table
              rowKey="id"
              columns={columns}
              dataSource={visibleApps}
              components={{ body: { row: SortableTableRow } }}
              onRow={(_, index): SortableTableRowProps => ({
                'data-sort-index': index,
                'data-sort-disabled': !canReorder,
              })}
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
                selectedRowKeys: selectedAppIds,
                onChange: (keys) => setSelectedRowKeys(keys.map(String)),
              }}
            />
          </DragDropProvider>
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
                <DragDropProvider onDragEnd={handleDragEnd}>
                  <ul className={styles.appList}>
                    {visibleApps.map((app, index) => (
                      <SortableListRow
                        key={app.id}
                        id={app.id}
                        index={index}
                        name={app.name}
                        disabled={!canReorder}
                      >
                        <button
                          type="button"
                          className={styles.appSelection}
                          aria-pressed={selectedIds.has(app.id)}
                          onClick={() =>
                            setSelectedRowKeys((keys) =>
                              keys.includes(app.id)
                                ? keys.filter((id) => id !== app.id)
                                : [...keys, app.id],
                            )
                          }
                        >
                          <img
                            src={getAppIconUrl(app.icon)}
                            alt=""
                            width={28}
                            height={28}
                            className={styles.appIcon}
                          />
                          {app.name}
                        </button>
                      </SortableListRow>
                    ))}
                  </ul>
                </DragDropProvider>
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
