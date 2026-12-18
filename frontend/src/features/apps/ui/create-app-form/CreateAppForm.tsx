import { PlusIcon } from '@assets/icons'
import {
  APP_ICON_ACCEPT,
  SECONDARY_ICON_ACCEPT,
} from '@features/apps/consts/apps.consts'
import { useAppCategories } from '@entities/apps/hooks/use-app-categories'
import type { ICreateApp } from '@features/apps/types/apps.types'
import { Button } from '@shared/ui'
import { Form, Input, Select, Upload, type FormInstance } from 'antd'
import { lazy, Suspense } from 'react'

const AppDescriptionEditor = lazy(() => import('./AppDescriptionEditor'))

interface ICreateAppFormProps {
  form: FormInstance<ICreateApp>
  onFinish: (values: ICreateApp) => Promise<void> | void
  loading?: boolean
  submitLabel?: string
  iconRequired?: boolean
  open: boolean
}

export const CreateAppForm = ({
  form,
  onFinish,
  loading = false,
  submitLabel = 'Создать',
  iconRequired = true,
  open,
}: ICreateAppFormProps) => {
  const { data: categories = [], isLoading, isError } = useAppCategories(open)

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      onFinish={onFinish}
      scrollToFirstError={{ focus: true }}
    >
      <Form.Item
        name="icon"
        label="Оригинальная иконка"
        valuePropName="fileList"
        getValueFromEvent={(event) => event.fileList}
        rules={
          iconRequired
            ? [{ required: true, message: 'Добавьте изображение' }]
            : []
        }
      >
        <Upload
          beforeUpload={() => false}
          maxCount={1}
          accept={APP_ICON_ACCEPT}
          listType="picture"
        >
          <Button view="primary" icon={<PlusIcon />}>
            Выбрать изображение
          </Button>
        </Upload>
      </Form.Item>

      <Form.Item
        name="secondaryIcon"
        label="Дополнительное фото"
        extra="JPG, PNG или WebP до 2 МБ"
        valuePropName="fileList"
        getValueFromEvent={(event) => event.fileList}
      >
        <Upload
          beforeUpload={() => false}
          maxCount={1}
          accept={SECONDARY_ICON_ACCEPT}
          listType="picture"
        >
          <Button view="primary" icon={<PlusIcon />}>
            Выбрать фото
          </Button>
        </Upload>
      </Form.Item>

      <Form.Item
        name="name"
        label="Оригинальное название"
        rules={[
          { required: true, whitespace: true, message: 'Введите название' },
        ]}
      >
        <Input placeholder="Название" autoComplete="off" />
      </Form.Item>

      <Form.Item name="alternateName" label="Второе название">
        <Input
          placeholder="Отображается в скобках"
          autoComplete="off"
          maxLength={160}
        />
      </Form.Item>

      <Suspense fallback={null}>
        <Form.Item
          name="descriptionMarkdown"
          label="Дополнительная информация"
          extra="Текст появится на странице загрузки приложения."
          rules={[{ max: 10000, message: 'Введите не больше 10 000 символов' }]}
        >
          <AppDescriptionEditor />
        </Form.Item>
      </Suspense>

      <Form.Item name="categoryIds" label="Категории">
        <Select
          mode="multiple"
          allowClear
          loading={isLoading}
          placeholder="Выберите категории"
          options={categories.map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
          showSearch={{ optionFilterProp: 'label' }}
          notFoundContent={
            isError
              ? 'Не удалось загрузить категории'
              : 'Категории добавляются в настройках'
          }
        />
      </Form.Item>

      <Form.Item
        name="price"
        label="Цена"
        rules={[{ required: true, message: 'Укажите цену' }]}
      >
        <Input placeholder="Цена" autoComplete="off" inputMode="decimal" />
      </Form.Item>

      <Form.Item
        name="s3Key"
        label="s3Key"
        rules={[{ required: true, message: 'Укажите s3Key' }]}
      >
        <Input placeholder="s3Key" autoComplete="off" />
      </Form.Item>

      <Form.Item
        name="bundleIdentifier"
        label="bundleIdentifier"
        rules={[{ required: true, message: 'Укажите bundleIdentifier' }]}
      >
        <Input placeholder="bundleIdentifier" autoComplete="off" />
      </Form.Item>

      <Form.Item
        name="bundleVersion"
        label="bundleVersion"
        rules={[{ required: true, message: 'Укажите bundleVersion' }]}
      >
        <Input placeholder="bundleVersion" autoComplete="off" />
      </Form.Item>

      <Form.Item name="appVersion" label="Версия приложения">
        <Input
          placeholder="По умолчанию — bundleVersion"
          autoComplete="off"
          maxLength={64}
        />
      </Form.Item>

      <Form.Item
        name="minimumIosVersion"
        label="Минимальная версия iOS"
        rules={[
          {
            pattern: /^(?:\d+(?:\.\d+){0,2})?$/,
            message: 'Введите версию в формате 16.0 или 15.8.3',
          },
        ]}
      >
        <Input placeholder="Например, 16.0" autoComplete="off" maxLength={32} />
      </Form.Item>

      <Button view="primary" htmlType="submit" loading={loading}>
        {submitLabel}
      </Button>
    </Form>
  )
}
