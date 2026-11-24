import { useCreateDownloadLink } from '@entities/downloads/hooks/use-create-download-link'
import { Button } from '@shared/ui'
import { Input, message, Modal } from 'antd'
import { useState } from 'react'

interface Props {
  appIds: string[]
}

export const GenerateDownloadLinkButton = ({ appIds }: Props) => {
  const mutation = useCreateDownloadLink()
  const [manualCopyUrl, setManualCopyUrl] = useState('')

  const handleClick = async () => {
    let url: string
    try {
      const result = await mutation.mutateAsync(appIds)
      url = new URL(result.url, window.location.origin).toString()
    } catch {
      message.error('Не удалось создать ссылку')
      return
    }

    try {
      await navigator.clipboard.writeText(url)
      message.success('Ссылка создана и скопирована')
    } catch {
      setManualCopyUrl(url)
    }
  }

  const count = appIds.length
  const title =
    count > 1 ? `Сгенерировать ссылку (${count})` : 'Сгенерировать ссылку'

  return (
    <>
      <Button
        loading={mutation.isPending}
        disabled={count === 0}
        onClick={handleClick}
        view="primary"
      >
        {title}
      </Button>
      <Modal
        open={Boolean(manualCopyUrl)}
        onCancel={() => setManualCopyUrl('')}
        title="Скопируйте ссылку"
        footer={null}
        centered
      >
        <Input
          aria-label="Ссылка для скачивания"
          readOnly
          value={manualCopyUrl}
          onFocus={(event) => event.currentTarget.select()}
          style={{ fontSize: 16 }}
        />
      </Modal>
    </>
  )
}
