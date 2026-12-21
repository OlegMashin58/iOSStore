import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Form, Input, Modal, Spin, message } from 'antd'
import {
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  KeyOutlined,
  PlusOutlined,
} from '@ant-design/icons'
import { useAuth } from '@app/providers'
import { api } from '@shared/api/client'
import { Button as ActionButton, ConfirmationModal, Text } from '@shared/ui'
import styles from './accounts.module.less'

type Account = { id: string; name: string; login: string }
type Fields = { name: string; login: string; password?: string }

export const AdminAccountsPage = () => {
  const { isAdmin } = useAuth()
  const [editor, setEditor] = useState<Account | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Account | null>(null)
  const [saving, setSaving] = useState(false)
  const [copying, setCopying] = useState('')
  const [manualLink, setManualLink] = useState('')
  const accounts = useQuery({
    queryKey: ['shared-accounts'],
    enabled: isAdmin,
    gcTime: 0,
    queryFn: async () => (await api.get<Account[]>('/accounts')).data,
  })

  if (!isAdmin) return <Navigate to="/account/profile" replace />

  const save = async ({ name, login, password }: Fields) => {
    if (!editor || saving) return
    setSaving(true)
    const data = {
      name: name.trim(),
      login: login.trim(),
      password: password || undefined,
    }
    try {
      if (editor === 'new') await api.post('/accounts', data)
      else await api.put(`/accounts/${editor.id}`, data)
      setEditor(null)
      await accounts.refetch()
    } catch {
      message.error('Не удалось сохранить аккаунт')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleting || saving) return
    setSaving(true)
    try {
      await api.delete(`/accounts/${deleting.id}`)
      setDeleting(null)
      await accounts.refetch()
    } catch {
      message.error('Не удалось удалить аккаунт')
    } finally {
      setSaving(false)
    }
  }

  const copyLink = async (id: string) => {
    setCopying(id)
    const link = api
      .post<{ token: string }>(`/accounts/${id}/links`)
      .then(({ data }) => `${window.location.origin}/access#${data.token}`)
    try {
      // Safari requires clipboard access to start during the click.
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/plain': link.then(
              (url) => new Blob([url], { type: 'text/plain' }),
            ),
          }),
        ])
      } else {
        const url = await link
        await navigator.clipboard.writeText(url)
      }
      message.success('Ссылка скопирована. Она действует 15 минут.')
    } catch {
      try {
        setManualLink(await link)
      } catch {
        message.error('Не удалось создать ссылку')
      }
    } finally {
      setCopying('')
    }
  }

  return (
    <section className={styles.accounts}>
      <div className={styles.heading}>
        <Text as="h1" variant="title" text="Аккаунты" />
        <ActionButton
          view="primary"
          icon={<PlusOutlined />}
          onClick={() => setEditor('new')}
        >
          Добавить аккаунт
        </ActionButton>
      </div>
      <p className={styles.hint}>
        Каждая ссылка действует 15 минут. Отправляйте её только получателю.
      </p>
      {accounts.isLoading && <Spin />}
      {accounts.isError && (
        <Alert type="error" title="Не удалось загрузить аккаунты" />
      )}
      {accounts.data?.length === 0 && (
        <div className={styles.empty}>
          <KeyOutlined />
          <strong>Аккаунтов пока нет</strong>
          <span>
            Добавьте аккаунт App Store, чтобы создать ссылку для входа.
          </span>
        </div>
      )}
      <ul className={styles.list}>
        {accounts.data?.map((account) => (
          <li key={account.id}>
            <div className={styles.identity}>
              <span className={styles.avatar} aria-hidden="true">
                {Array.from(account.name)[0]}
              </span>
              <div>
                <strong>{account.name}</strong>
                <p>{account.login}</p>
              </div>
            </div>
            <div className={styles.actions}>
              <ActionButton
                view="white"
                icon={<CopyOutlined />}
                loading={copying === account.id}
                disabled={!!copying && copying !== account.id}
                onClick={() => copyLink(account.id)}
              >
                Скопировать ссылку
              </ActionButton>
              <Button
                type="text"
                icon={<EditOutlined />}
                aria-label={`Изменить ${account.name}`}
                onClick={() => setEditor(account)}
              />
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={`Удалить ${account.name}`}
                onClick={() => setDeleting(account)}
              />
            </div>
          </li>
        ))}
      </ul>
      {editor && (
        <Modal
          open
          centered
          title={editor === 'new' ? 'Новый аккаунт' : 'Изменить аккаунт'}
          onCancel={() => !saving && setEditor(null)}
          footer={null}
        >
          <Form<Fields>
            layout="vertical"
            requiredMark={false}
            onFinish={save}
            initialValues={
              editor === 'new' ? {} : { name: editor.name, login: editor.login }
            }
            autoComplete="off"
          >
            <Form.Item
              name="name"
              label="Название аккаунта"
              rules={[
                {
                  required: true,
                  whitespace: true,
                  message: 'Введите название аккаунта',
                },
              ]}
            >
              <Input maxLength={100} placeholder="Например, Олег" />
            </Form.Item>
            <Form.Item
              name="login"
              label="Логин"
              rules={[
                { required: true, whitespace: true, message: 'Введите логин' },
              ]}
            >
              <Input
                maxLength={320}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
            </Form.Item>
            <Form.Item
              name="password"
              label="Пароль"
              rules={[
                {
                  required: editor === 'new',
                  whitespace: true,
                  message: 'Введите пароль',
                },
              ]}
            >
              <Input.Password
                maxLength={512}
                autoComplete="new-password"
                placeholder={
                  editor === 'new'
                    ? ''
                    : 'Оставьте пустым, чтобы сохранить пароль'
                }
              />
            </Form.Item>
            {editor !== 'new' && (
              <p className={styles.hint}>
                После сохранения старые ссылки перестанут действовать.
              </p>
            )}
            <ActionButton
              block
              view="primary"
              htmlType="submit"
              loading={saving}
            >
              Сохранить
            </ActionButton>
          </Form>
        </Modal>
      )}
      <ConfirmationModal
        open={!!deleting}
        title={`Удалить аккаунт «${deleting?.name}» и отключить все ссылки?`}
        confirmText="Удалить"
        confirmLoading={saving}
        onCancel={() => !saving && setDeleting(null)}
        onConfirm={remove}
      />
      <Modal
        open={!!manualLink}
        centered
        title="Скопируйте ссылку в течение 15 минут"
        footer={null}
        onCancel={() => setManualLink('')}
      >
        <Input
          aria-label="Ссылка на аккаунт"
          readOnly
          value={manualLink}
          onFocus={(event) => event.currentTarget.select()}
        />
      </Modal>
    </section>
  )
}
