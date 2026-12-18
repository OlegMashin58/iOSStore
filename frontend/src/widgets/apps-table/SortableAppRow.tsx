import { useSortable } from '@dnd-kit/react/sortable'
import { createContext, useContext, useId } from 'react'
import type { ComponentProps } from 'react'

import styles from './appsTable.module.less'

const DragHandleContext = createContext<{
  handleRef: ReturnType<typeof useSortable>['handleRef']
  disabled: boolean
} | null>(null)

export const AppDragHandle = ({ name }: { name: string }) => {
  const handle = useContext(DragHandleContext)

  return (
    <button
      type="button"
      ref={handle?.handleRef}
      disabled={handle?.disabled}
      className={styles.dragHandle}
      aria-label={`Переместить ${name}`}
    >
      <span className={styles.grip} aria-hidden="true" />
    </button>
  )
}

export interface SortableTableRowProps extends ComponentProps<'tr'> {
  'data-row-key'?: string
  'data-sort-index'?: number
  'data-sort-disabled'?: boolean
}

export const SortableTableRow = ({
  'data-row-key': id,
  'data-sort-index': index = 0,
  'data-sort-disabled': disabled = true,
  children,
  ...props
}: SortableTableRowProps) => {
  const fallbackId = useId()
  const { ref, handleRef } = useSortable({
    id: id ?? fallbackId,
    index,
    disabled,
  })

  return (
    <DragHandleContext.Provider value={{ handleRef, disabled }}>
      <tr {...props} ref={ref} data-row-key={id}>
        {children}
      </tr>
    </DragHandleContext.Provider>
  )
}
