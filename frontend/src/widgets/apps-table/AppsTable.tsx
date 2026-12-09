import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import {
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query'
import { Checkbox, Empty, Spin, Switch, Table, message } from 'antd'
import { useState } from 'react'
import { useAuth } from '@app/providers/auth/AuthProvider'
import { adminAppsQueryKey, appsQueryKey } from '@entities/apps/api/apps.query'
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

interface AppVisibilityChange {
  id: string
  isVisible: boolean
}

const visibilityMutationKey = [...adminAppsQueryKey, 'visibility'] as const

export const AppsTable = () => {
  const { user } = useAuth()
  const isAdmin = Boolean(user?.isAdmin)
  const queryClient = useQueryClient()
  const { apps, isLoading, isError } = useTableData(isAdmin)
  const [selectedRowKeys, setSelectedRowKeys] = useState<string[]>([])
  const [editingApp, setEditingApp] = useState<IApp | null>(null)
  const [appToDelete, setAppToDelete] = useState<IApp | null>(null)
  const { mutate: removeApp, isPending: isDeleting } = useDeleteApp()
  const reorder = useMutation({
    mutationFn: (nextApps: IApp[]) =>
      api.put('/apps/order', { appIds: nextApps.map((app) => app.id) }),
    onSuccess: (_, nextApps) => {
      const positions = new Map(
        nextApps.map((app, index) => [app.id, index + 1]),
      )
      queryClient.setQueryData<IApp[]>(adminAppsQueryKey, (cachedApps) =>
        cachedApps?.map((app) => ({
          ...app,
          sortOrder: positions.get(app.id) ?? app.sortOrder,
        })),
      )
    },
    onError: () => message.error('Не удалось сохранить порядок приложений'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: appsQueryKey }),
  })
  const visibility = useMutation({
    mutationKey: visibilityMutationKey,
    mutationFn: ({ id, isVisible }: AppVisibilityChange) =>
      api.patch(`/apps/${id}/visibility`, { isVisible }),
    onSuccess: (_, { id, isVisible }) => {
      queryClient.setQueryData<IApp[]>(adminAppsQueryKey, (cachedApps) =>
        cachedApps?.map((app) => (app.id === id ? { ...app, isVisible } : app)),
      )
      return queryClient.invalidateQueries({ queryKey: appsQueryKey })
    },
    onError: () => message.error('Не удалось изменить видимость приложения'),
  })
  const pendingVisibilityIds = new Set(
    useMutationState({
      filters: { mutationKey: visibilityMutationKey, status: 'pending' },
      select: ({ state }) => (state.variables as AppVisibilityChange).id,
    }),
  )
  const appsById = new Map(apps.map((app) => [app.id, app]))
  const visibleApps = reorder.isPending
    ? reorder.variables.map((app) => appsById.get(app.id) ?? app)
    : apps
  const selectedAppIds = selectedRowKeys.filter((id) => appsById.has(id))
  const selectedIds = new Set(selectedAppIds)
  const selectedCount = selectedAppIds.length
  const canReorder = isAdmin && apps.length > 1 && !reorder.isPending

  const renderVisibility = (app: IApp) => (
    <Switch
      className={styles.visibilitySwitch}
      checked={app.isVisible ?? true}
      loading={pendingVisibilityIds.has(app.id)}
      aria-label={`В каталоге: ${app.name}`}
      onChange={(isVisible) => visibility.mutate({ id: app.id, isVisible })}
    />
  )

  const { columns } = useColumns({
    onEdit: setEditingApp,
    onDelete: setAppToDelete,
    renderVisibility: isAdmin ? renderVisibility : undefined,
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
                        {isAdmin && renderVisibility(app)}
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
