import { DragDropProvider, type DragEndEvent } from '@dnd-kit/react'
import { isSortable } from '@dnd-kit/react/sortable'
import {
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query'
import { Checkbox, Empty, Input, Spin, Switch, Table, message } from 'antd'
import { useRef, useState, type MouseEvent } from 'react'
import { useAuth } from '@app/providers/auth/AuthProvider'
import { adminAppsQueryKey, appsQueryKey } from '@entities/apps/api/apps.query'
import { useTableData, useColumns } from './hooks'
import { GenerateDownloadLinkButton } from '@features/apps/ui/generate-download-link-button/GenerateDowloadLinkButton'
import { api } from '@shared/api/client'
import { Button, ConfirmationModal, Text } from '@shared/ui'
import { CreateAppModal } from '@widgets/create-app-modal/CreateAppModal'
import { useDeleteApp } from '@features/apps/hooks'
import type { IApp } from '@entities/apps/types/apps.types'
import { AppIcon } from '@entities/apps/ui/app-icon/AppIcon'
import { getAppName } from '@entities/apps/utils/app-name'
import { getAppIconUrl, getCategory } from '@shared/utils'
import { DeleteIcon, EditIcon } from '@assets/icons'
import { SortableTableRow, type SortableTableRowProps } from './SortableAppRow'
import { appRowSensors, isAppRowControl } from './row-interaction'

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
  const pointerDragged = useRef(false)
  const [search, setSearch] = useState('')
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
  const orderedApps = reorder.isPending
    ? reorder.variables.map((app) => appsById.get(app.id) ?? app)
    : apps
  const searchTerm = search.trim().toLowerCase()
  const visibleApps = searchTerm
    ? orderedApps.filter((app) =>
        [getAppName(app), getCategory(app), app.bundleIdentifier].some(
          (value) => value?.toLowerCase().includes(searchTerm),
        ),
      )
    : orderedApps
  const visibleIds = new Set(visibleApps.map((app) => app.id))
  const selectedAppIds = selectedRowKeys.filter((id) => appsById.has(id))
  const selectedIds = new Set(selectedAppIds)
  const selectedCount = selectedAppIds.length
  const visibleSelectedCount = selectedAppIds.filter((id) =>
    visibleIds.has(id),
  ).length
  const canReorder = isAdmin && visibleApps.length > 1 && !reorder.isPending
  const emptyText = isError
    ? 'Не удалось загрузить приложения'
    : searchTerm
      ? 'Приложения не найдены'
      : 'Нет приложений'

  const setVisibleSelection = (ids: string[]) => {
    setSelectedRowKeys((keys) => [
      ...keys.filter((id) => !visibleIds.has(id)),
      ...ids,
    ])
  }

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

  const handleRowClick = (event: MouseEvent, id: string) => {
    if (
      event.defaultPrevented ||
      (event.detail > 0 && pointerDragged.current) ||
      isAppRowControl(event.target)
    ) {
      return
    }

    setSelectedRowKeys((keys) =>
      keys.includes(id) ? keys.filter((key) => key !== id) : [...keys, id],
    )
  }

  const handleDragEnd = ({ canceled, operation: { source } }: DragEndEvent) => {
    if (canceled || !canReorder || !isSortable(source)) {
      return
    }

    const { initialIndex, index } = source
    if (initialIndex === index || visibleApps[initialIndex]?.id !== source.id) {
      return
    }

    const reordered = [...visibleApps]
    const [movedApp] = reordered.splice(initialIndex, 1)
    reordered.splice(index, 0, movedApp)
    let visibleIndex = 0
    reorder.mutate(
      apps.map((app) =>
        visibleIds.has(app.id) ? reordered[visibleIndex++] : app,
      ),
    )
  }

  const dragHandlers = {
    sensors: appRowSensors,
    onBeforeDragStart: () => {
      pointerDragged.current = true
    },
    onDragEnd: handleDragEnd,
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
    <div
      className={styles.appsTable}
      onPointerDownCapture={() => {
        pointerDragged.current = false
      }}
    >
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

      <Input
        className={styles.search}
        type="search"
        size="large"
        aria-label="Поиск приложений"
        placeholder="Название, категория или Bundle ID"
        autoComplete="off"
        allowClear
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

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
          <DragDropProvider {...dragHandlers}>
            <Table
              rowKey="id"
              columns={columns}
              dataSource={visibleApps}
              components={{ body: { row: SortableTableRow } }}
              onRow={(app, index): SortableTableRowProps => ({
                'data-sort-index': index,
                'data-sort-disabled': !canReorder,
                className: canReorder
                  ? styles.draggableRow
                  : styles.selectableRow,
                onClick: (event) => handleRowClick(event, app.id),
              })}
              pagination={false}
              bordered
              loading={isLoading}
              locale={{ emptyText }}
              tableLayout="auto"
              rowSelection={{
                selectedRowKeys: selectedAppIds.filter((id) =>
                  visibleIds.has(id),
                ),
                onChange: (keys) => setVisibleSelection(keys.map(String)),
              }}
            />
          </DragDropProvider>
        </div>

        <div className={styles.mobileList}>
          <Spin spinning={isLoading}>
            {!isLoading && visibleApps.length === 0 && (
              <Empty description={emptyText} />
            )}
            {visibleApps.length > 0 && (
              <>
                <Checkbox
                  className={styles.selectAll}
                  checked={visibleSelectedCount === visibleApps.length}
                  indeterminate={
                    visibleSelectedCount > 0 &&
                    visibleSelectedCount < visibleApps.length
                  }
                  onChange={({ target: { checked } }) =>
                    setVisibleSelection(checked ? [...visibleIds] : [])
                  }
                >
                  Выбрать все
                </Checkbox>
                <ul className={styles.appList}>
                  {visibleApps.map((app) => (
                    <li
                      key={app.id}
                      className={`${styles.appRow} ${styles.selectableRow}`}
                      onClick={(event) => handleRowClick(event, app.id)}
                    >
                      <button
                        type="button"
                        className={styles.appSelection}
                        data-app-row-select="true"
                        aria-pressed={selectedIds.has(app.id)}
                      >
                        <AppIcon
                          icon={getAppIconUrl(app.icon)}
                          secondaryIcon={
                            app.secondaryIcon
                              ? getAppIconUrl(app.secondaryIcon)
                              : undefined
                          }
                          size={28}
                          className={styles.appIcon}
                        />
                        {getAppName(app)}
                      </button>
                      {isAdmin && (
                        <div className={styles.mobileActions}>
                          {renderVisibility(app)}
                          <button
                            type="button"
                            className={styles.actionButton}
                            aria-label={`Редактировать ${getAppName(app)}`}
                            onClick={() => setEditingApp(app)}
                          >
                            <EditIcon />
                          </button>
                          <button
                            type="button"
                            className={styles.actionButton}
                            aria-label={`Удалить ${getAppName(app)}`}
                            onClick={() => setAppToDelete(app)}
                          >
                            <DeleteIcon />
                          </button>
                        </div>
                      )}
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
