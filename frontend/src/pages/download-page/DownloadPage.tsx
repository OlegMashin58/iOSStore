import { QRCode, Spin } from 'antd'
import { lazy, Suspense } from 'react'
import { useParams } from 'react-router-dom'
import { DownloadIcon, TimerIcon } from '@assets/icons'
import { useDownloadInfo } from '@entities/downloads/hooks/use-download-info'
import { AppIcon } from '@entities/apps/ui/app-icon/AppIcon'
import { getAppName } from '@entities/apps/utils/app-name'
import { Button, Text } from '@shared/ui'
import { formatDuration, getAppIconUrl, getCategory } from '@shared/utils'
import { useCountdown } from '@shared/hooks/use-countdown'
import classNames from 'classnames'
import styles from './downloaPage.module.less'

const sizeFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'unit',
  unit: 'megabyte',
  maximumFractionDigits: 1,
})

const AppDownloadDescription = lazy(() => import('./AppDownloadDescription'))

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
    const apiUrl = import.meta.env.VITE_API_URL.replace(/\/$/, '')
    const manifestUrl = new URL(
      `${apiUrl}/downloads/${token}/apps/${appId}/manifest.plist`,
      window.location.origin,
    )

    const installUrl =
      `itms-services://?action=download-manifest&url=` +
      encodeURIComponent(manifestUrl.href)

    window.location.assign(installUrl)
  }

  const timer = `Ссылка будет действительна еще ${formatDuration(timeLeftMs)}`
  const isMultiple = data.apps.length > 1

  return (
    <main className={styles.downloadPage}>
      <div
        className={classNames(styles.block, {
          [styles.multiple]: isMultiple,
        })}
      >
        <div className={styles.appsList}>
          {data.apps.map((app) => (
            <article className={styles.appInfo} key={app.id}>
              <div className={styles.appIdentity}>
                <AppIcon
                  icon={getAppIconUrl(app.icon)}
                  secondaryIcon={
                    app.secondaryIcon
                      ? getAppIconUrl(app.secondaryIcon)
                      : undefined
                  }
                  size={isMultiple ? 56 : 88}
                  className={styles.appIcon}
                />
                <div className={styles.appMeta}>
                  <Text
                    as={isMultiple ? 'h2' : 'h1'}
                    variant="title"
                    text={getAppName(app)}
                  />
                  <Text variant="subtitle" text={getCategory(app)} />
                </div>
              </div>

              <div className={styles.appContent}>
                <dl className={styles.appDetails}>
                  <div>
                    <dt>Версия</dt>
                    <dd>{app.version || 'Нет данных'}</dd>
                  </div>
                  <div>
                    <dt>Требуется iOS</dt>
                    <dd>
                      {app.minimumIosVersion
                        ? `${app.minimumIosVersion} и новее`
                        : 'Нет данных'}
                    </dd>
                  </div>
                  <div>
                    <dt>Размер</dt>
                    <dd>
                      {app.sizeBytes == null
                        ? 'Нет данных'
                        : sizeFormatter.format(app.sizeBytes / 1_000_000)}
                    </dd>
                  </div>
                </dl>
                {app.descriptionMarkdown && (
                  <Suspense fallback={null}>
                    <AppDownloadDescription
                      markdown={app.descriptionMarkdown}
                    />
                  </Suspense>
                )}
              </div>

              <Button
                className={styles.installButton}
                view="primary"
                onClick={() => handleInstall(app.id)}
                icon={<DownloadIcon stroke="#fff" />}
                aria-label={`Установить ${getAppName(app)}`}
              >
                Установить
              </Button>
            </article>
          ))}
        </div>

        <p className={styles.installHelp}>
          Возможно, ссылка открылась внутри Avito или другого приложения:
          нажмите «⋯» в углу экрана, выберите{' '}
          <strong>«Открыть в Safari»</strong> и нажмите кнопку ещё раз. Не
          помогло или вышла ошибка — напишите мне.
        </p>

        <section
          className={styles.qrSection}
          aria-labelledby="install-qr-title"
        >
          <QRCode
            value={window.location.href}
            size={128}
            marginSize={4}
            bordered={false}
            bgColor="#fff"
            role="img"
            aria-label="QR-код ссылки на установку"
          />
          <div>
            <h2 className={styles.qrTitle} id="install-qr-title">
              Установить на другом устройстве
            </h2>
            <p className={styles.qrInstructions}>
              Наведите камеру iPhone на QR-код и откройте ссылку.
            </p>
          </div>
        </section>

        <div className={styles.timerContainer}>
          <TimerIcon />
          <Text text={timer} variant="small" />
        </div>

        <section
          className={styles.nextSteps}
          aria-labelledby="next-steps-title"
        >
          <h2 id="next-steps-title">Что дальше</h2>
          <ol>
            <li>
              <strong>Дождитесь полной загрузки.</strong> Значок приложения
              появится на экране «Домой»; пока идёт загрузка, он затемнён.
              Открывать приложение пока не нужно.
            </li>
            <li>
              <strong>Оплатите.</strong> Напишите мне, что приложение
              загрузилось, — я подскажу, как оплатить.
            </li>
            <li>
              <strong>Активируйте приложение.</strong> Я пришлю временный Apple
              ID. Войдите в него только в разделе «Контент и покупки». Из iCloud
              выходить не нужно.
            </li>
            <li>
              <strong>Проверьте и верните свой Apple ID</strong> в том же
              разделе.
            </li>
          </ol>
          <p>
            <strong>
              Если после оплаты приложение не заработало — вернём за него
              деньги.
            </strong>
          </p>
        </section>
      </div>
    </main>
  )
}
