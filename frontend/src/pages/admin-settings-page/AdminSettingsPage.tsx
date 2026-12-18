import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Form, Input, Spin, message } from 'antd'
import { isAxiosError } from 'axios'
import { useAuth } from '@app/providers/auth/AuthProvider'
import { appsQueryKey } from '@entities/apps/api/apps.query'
import {
  appCategoriesQueryKey,
  useAppCategories,
} from '@entities/apps/hooks/use-app-categories'
import type { AppCategory } from '@entities/apps/types/apps.types'
import { api } from '@shared/api/client'
import { ConfirmationModal, Text } from '@shared/ui'
import styles from './adminSettingsPage.module.less'

export const AdminSettingsPage = () => {
  const { isAdmin } = useAuth()
  const queryClient = useQueryClient()
  const [form] = Form.useForm<{ name: string }>()
  const [categoryToDelete, setCategoryToDelete] = useState<AppCategory | null>(
    null,
  )
  const {
    data: categories = [],
    isLoading,
    isError,
  } = useAppCategories(isAdmin)
  const refreshCategories = () =>
    queryClient.invalidateQueries({ queryKey: appCategoriesQueryKey })

  const create = useMutation({
    mutationFn: (name: string) => api.post('/apps/categories', { name }),
    onSuccess: async () => {
      form.resetFields()
      await refreshCategories()
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        form.setFields([{ name: 'name', errors: ['Такая категория уже есть'] }])
      } else {
        message.error('Не удалось добавить категорию')
      }
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/apps/categories/${id}`),
    onSuccess: async () => {
      setCategoryToDelete(null)
      await Promise.all([
        refreshCategories(),
        queryClient.invalidateQueries({ queryKey: appsQueryKey }),
      ])
    },
    onError: () => message.error('Не удалось удалить категорию'),
  })

  if (!isAdmin) return <Navigate to="/account/profile" replace />

  return (
    <section className={styles.settings}>
      <Text as="h1" variant="title" text="Категории приложений" />
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={({ name }) => create.mutate(name.trim())}
      >
        <Form.Item
          name="name"
          label="Название категории"
          rules={[
            {
              required: true,
              whitespace: true,
              message: 'Введите название категории',
            },
          ]}
        >
          <Input maxLength={80} autoComplete="off" />
        </Form.Item>
        <Button htmlType="submit" type="primary" loading={create.isPending}>
          Добавить категорию
        </Button>
      </Form>

      {isLoading && <Spin />}
      {isError && <Alert type="error" title="Не удалось загрузить категории" />}
      {!isLoading && !isError && categories.length === 0 && (
        <Text variant="normal" text="Категорий пока нет" />
      )}
      {categories.length > 0 && (
        <ul className={styles.categories}>
          {categories.map((category) => (
            <li key={category.id}>
              <span>{category.name}</span>
              <Button
                danger
                type="text"
                aria-label={`Удалить категорию «${category.name}»`}
                onClick={() => setCategoryToDelete(category)}
              >
                Удалить
              </Button>
            </li>
          ))}
        </ul>
      )}

      <ConfirmationModal
        open={Boolean(categoryToDelete)}
        title={`Удалить категорию «${categoryToDelete?.name ?? ''}» у всех приложений?`}
        confirmText="Удалить"
        confirmLoading={remove.isPending}
        onCancel={() => {
          if (!remove.isPending) setCategoryToDelete(null)
        }}
        onConfirm={() => {
          if (categoryToDelete) remove.mutate(categoryToDelete.id)
        }}
      />
    </section>
  )
}
