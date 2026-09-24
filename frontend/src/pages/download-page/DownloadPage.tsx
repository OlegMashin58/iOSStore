import { Image, Spin } from 'antd'
import { useParams } from 'react-router-dom'
import { DownloadIcon, TimerIcon } from '@assets/icons'
import { useDownloadInfo } from '@entities/downloads/hooks/use-download-info'
import { Button, Text } from '@shared/ui'
import { formatDuration, getAppIconUrl, getCategory } from '@shared/utils'
import { useCountdown } from '@shared/hooks/use-countdown'
import classNames from 'classnames'
import type { IDownloadApp } from '@entities/downloads/types/downloads.types'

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

  if (isError || !data?.apps?.length || isExpired) {
    return (
      <div className={styles.downloadPage}>
        <Text variant="title" text="Ссылка недействительна или истекла" />
      </div>
    )
  }

  const handleInstall = (appId: string) => {
    const manifestUrl =
      `${window.location.origin}` +
      `${import.meta.env.VITE_API_URL}` +
      `/downloads/${token}/apps/${appId}/manifest.plist`

    const installUrl =
      `itms-services://?action=download-manifest&url=` +
      encodeURIComponent(manifestUrl)

    window.location.href = installUrl
  }

  const timer = `Ссылка будет действительна еще ${formatDuration(timeLeftMs)}`
  const isMultiple = data.apps.length > 1

  const renderInstallButton = (app: IDownloadApp) => (
    <Button
      view="primary"
      onClick={() => handleInstall(app.id)}
      icon={<DownloadIcon stroke="#fff" />}
    >
      Установить
    </Button>
  )

  return (
    <div className={styles.downloadPage}>
      <div
        className={classNames(styles.block, {
          [styles.multiple]: isMultiple,
        })}
      >
        {isMultiple ? (
          <div className={styles.appsList}>
            {data.apps.map((app) => (
              <div className={styles.appInfo} key={app.id}>
                <Image
                  src={getAppIconUrl(app.icon)}
                  preview={false}
                  width={56}
                  height={56}
                />
                <div className={styles.appMeta}>
                  <Text variant="title" text={app.name} />
                  <Text variant="subtitle" text={getCategory(app.category)} />
                </div>
                {renderInstallButton(app)}
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className={styles.appInfo}>
              <Image
                src={getAppIconUrl(data.apps[0].icon)}
                preview={false}
                width={96}
                height={96}
              />
              <Text variant="title" text={data.apps[0].name} />
              <Text
                variant="subtitle"
                text={getCategory(data.apps[0].category)}
              />
            </div>
            {renderInstallButton(data.apps[0])}
          </>
        )}

        <div className={styles.timerContainer}>
          <TimerIcon />
          <Text text={timer} variant="small" />
        </div>
      </div>
    </div>
  )
}
