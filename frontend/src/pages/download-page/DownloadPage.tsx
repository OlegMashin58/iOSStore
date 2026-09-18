import { Image, Spin } from 'antd'
import { useParams } from 'react-router-dom'
import { DownloadIcon, TimerIcon } from '@assets/icons'
import { useDownloadInfo } from '@entities/downloads/hooks/use-download-info'
import { Button, Text } from '@shared/ui'
import { formatDuration, getAppIconUrl, getCategory } from '@shared/utils'
import { useCountdown } from '@shared/hooks/use-countdown'

import styles from './downloaPage.module.less'

export const DownloadPage = () => {
  const { token = '' } = useParams()

  const { data, isLoading, isError } = useDownloadInfo(token)

  const { timeLeftMs, isExpired } = useCountdown(data?.expiresAt)

  if (isLoading) {
    return (
      <div className={styles.downloadPage}>
        <Spin />
      </div>
    )
  }

  if (isError || !data || isExpired) {
    return (
      <div className={styles.downloadPage}>
        <Text variant="title" text="Ссылка недействительна или истекла" />
      </div>
    )
  }

  const handleInstall = () => {
    const manifestUrl =
      `${window.location.origin}` +
      `${import.meta.env.VITE_API_URL}` +
      `/downloads/${token}/manifest.plist`

    const installUrl =
      `itms-services://?action=download-manifest&url=` +
      encodeURIComponent(manifestUrl)

    window.location.href = installUrl
  }

  const timer = `Ссылка будет действительна еще ${formatDuration(timeLeftMs)}`

  return (
    <div className={styles.downloadPage}>
      <div className={styles.block}>
        <div className={styles.appInfo}>
          <Image
            src={getAppIconUrl(data.app.icon)}
            preview={false}
            width={96}
            height={96}
          />

          <Text variant="title" text={data.app.name} />

          <Text variant="subtitle" text={getCategory(data.app.category)} />
        </div>
        <Button
          view="primary"
          onClick={handleInstall}
          icon={<DownloadIcon stroke="#fff" />}
        >
          Установить
        </Button>

        <div className={styles.timerContainer}>
          <TimerIcon />
          <Text text={timer} variant="small" />
        </div>
      </div>

      {/* <div>
        <Button view="primary">На главную</Button>
      </div> */}
    </div>
  )
}
