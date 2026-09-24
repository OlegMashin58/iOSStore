import { useCreateDownloadLink } from '@entities/downloads/hooks/use-create-download-link'
import { Button } from '@shared/ui'
import { message } from 'antd'

interface Props {
  appIds: string[]
}

export const GenerateDownloadLinkButton = ({ appIds }: Props) => {
  const mutation = useCreateDownloadLink()

  const handleClick = async () => {
    const result = await mutation.mutateAsync(appIds)
    const url = new URL(result.url, window.location.origin).toString()

    await navigator.clipboard.writeText(url)

    message.success('Ссылка создана и скопирована')
  }

  const count = appIds.length
  const title =
    count > 1 ? `Сгенерировать ссылку (${count})` : 'Сгенерировать ссылку'

  return (
    <Button
      loading={mutation.isPending}
      disabled={count === 0}
      onClick={handleClick}
      view="primary"
    >
      {title}
    </Button>
  )
}
