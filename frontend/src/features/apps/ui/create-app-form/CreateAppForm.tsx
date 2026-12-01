import { PlusIcon } from '@assets/icons'
import {
  APP_CATEGORIES,
  APP_ICON_ACCEPT,
} from '@features/apps/consts/apps.consts'
import type { ICreateApp } from '@features/apps/types/apps.types'
import { Button } from '@shared/ui'
import { Form, Input, Select, Upload, type FormInstance } from 'antd'

interface ICreateAppFormProps {
  form: FormInstance<ICreateApp>
  onFinish: (values: ICreateApp) => Promise<void> | void
  loading?: boolean
  submitLabel?: string
  iconRequired?: boolean
}

export const CreateAppForm = ({
  form,
  onFinish,
  loading = false,
  submitLabel = 'Создать',
  iconRequired = true,
}: ICreateAppFormProps) => {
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
        label="Изображение"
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
        name="name"
        label="Название"
        rules={[{ required: true, message: 'Введите название' }]}
      >
        <Input placeholder="Название" autoComplete="off" />
      </Form.Item>

      <Form.Item
        name="category"
        label="Категория"
        rules={[{ required: true, message: 'Выберите категорию' }]}
      >
        <Select placeholder="Категория" options={APP_CATEGORIES} />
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
        <Input
          placeholder="Например, 16.0"
          autoComplete="off"
          maxLength={32}
        />
      </Form.Item>

      <Button view="primary" htmlType="submit" loading={loading}>
        {submitLabel}
      </Button>
    </Form>
  )
}
