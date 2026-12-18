import { useEffect } from 'react'
import type { ICreateApp } from '@features/apps/types/apps.types'
import type { IApp } from '@entities/apps/types/apps.types'
import { CreateAppForm } from '@features/apps/ui'
import { useCreateApp, useUpdateApp } from '@features/apps/hooks'
import { getAppIconUrl } from '@shared/utils'
import { message, Modal } from 'antd'
import { useForm } from 'antd/es/form/Form'

import styles from './createAppModal.module.less'

interface ICreateAppModalProps {
  open: boolean
  onCancel: () => void
  app?: IApp | null
}

export const CreateAppModal = ({
  open,
  onCancel,
  app,
}: ICreateAppModalProps) => {
  const [form] = useForm<ICreateApp>()
  const { mutate: create, isPending: isCreating } = useCreateApp()
  const { mutate: update, isPending: isUpdating } = useUpdateApp()

  const isEdit = Boolean(app)
  const isPending = isCreating || isUpdating

  useEffect(() => {
    if (!open) {
      return
    }

    if (!app) {
      form.resetFields()
      return
    }

    form.setFieldsValue({
      name: app.name,
      alternateName: app.alternateName ?? '',
      descriptionMarkdown: app.descriptionMarkdown ?? '',
      categoryIds: app.categories?.map(({ id }) => id) ?? [],
      secondaryIcon: app.secondaryIcon
        ? [
            {
              uid: 'secondary-icon',
              name: 'Дополнительное фото',
              status: 'done',
              url: getAppIconUrl(app.secondaryIcon),
            },
          ]
        : undefined,
      price: app.price,
      s3Key: app.s3Key ?? '',
      bundleIdentifier: app.bundleIdentifier ?? '',
      bundleVersion: app.bundleVersion ?? '',
      appVersion: app.appVersion ?? '',
      minimumIosVersion: app.minimumIosVersion ?? '',
      icon: [
        {
          uid: '-1',
          name: 'icon',
          status: 'done',
          url: getAppIconUrl(app.icon),
        },
      ],
    })
  }, [open, app, form])

  const handleClose = () => {
    form.resetFields()
    onCancel()
  }

  const normalize = (values: ICreateApp): ICreateApp => ({
    ...values,
    name: values.name.trim(),
    alternateName: values.alternateName?.trim() ?? '',
    s3Key: values.s3Key?.trim() ?? '',
    bundleIdentifier: values.bundleIdentifier?.trim() ?? '',
    bundleVersion: values.bundleVersion?.trim() ?? '',
    appVersion: values.appVersion?.trim() ?? '',
    minimumIosVersion: values.minimumIosVersion?.trim() ?? '',
  })

  const handleCreate = (values: ICreateApp) => {
    const normalized = normalize(values)

    if (app) {
      update(
        { id: app.id, values: normalized },
        {
          onSuccess: () => {
            message.success('Приложение обновлено')
            handleClose()
          },
          onError: () => {
            message.error('Не удалось обновить приложение')
          },
        },
      )
      return
    }

    create(normalized, {
      onSuccess: () => {
        message.success('Приложение создано')
        handleClose()
      },
      onError: () => {
        message.error('Не удалось создать приложение')
      },
    })
  }

  return (
    <Modal
      className={styles.dialog}
      open={open}
      onCancel={handleClose}
      footer={false}
      mask={{ closable: false }}
      destroyOnHidden
      classNames={{ body: styles.body, close: styles.close }}
      title={isEdit ? 'Редактировать приложение' : 'Создать приложение'}
    >
      <CreateAppForm
        open={open}
        form={form}
        onFinish={handleCreate}
        loading={isPending}
        submitLabel={isEdit ? 'Сохранить' : 'Создать'}
        iconRequired={!isEdit}
      />
    </Modal>
  )
}
