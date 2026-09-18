import { useApps } from '@entities/apps/hooks'
import { CatalogCard } from '@features/catalog/ui/catalog-card/CatalogCard'
import { toCatalogApp } from '@features/catalog/utils'
import { FeatureBanner, HeroBlock, Text } from '@shared/ui'

import styles from './catalogPage.module.less'
import { useMemo, useState } from 'react'
import { FloatBar } from '@features/catalog/ui/float-bar/FloatBar'
import { Empty, Spin } from 'antd'

const TEXT_CONSTANTS = {
  TITLE: 'Каталог приложений',
  DESCRIPTION:
    'Скачивайте недоступные приложения для IPhone. Без подписок и скрытых платежей.',
}

export const CatalogPage = () => {
  const { data: apps = [], isLoading, isError } = useApps()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  const toggleCard = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const catalogApps = useMemo(() => apps.map(toCatalogApp), [apps])

  const selectedApps = useMemo(
    () => catalogApps.filter((app) => selectedIds.has(app.id)),
    [catalogApps, selectedIds],
  )

  const handleOrder = async () => {
    const appNames = selectedApps.map((app) => app.name).join(', ')
    // Формируем красивое сообщение
    const message = `Здравствуйте! Хочу заказать следующие приложения: ${appNames}.\nПодскажите, пожалуйста, актуально ли объявление и возможна ли доставка?`

    // 1. Копируем в буфер
    try {
      await navigator.clipboard.writeText(message)
      alert('Сообщение скопировано! Перейдите в чат и вставьте его (Ctrl+V).')
    } catch (err) {
      console.error('Не удалось скопировать текст', err)
      // Фолбэк для старых браузеров или если нет прав
      alert('Скопируйте текст вручную:\n\n' + message)
    }

    // 2. Открываем чат на Авито
    // ВАЖНО: itemId должен быть реальным ID объявления продавца

    const link = `https://www.avito.ru/profile/messenger/channel/u2i-cb_VlX7YqSfcCDJJAUmjlA`
    window.open(link, '_blank')
  }

  const handleClear = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  const hasSelected = selectedApps.length > 0

  const catalogList = () => {
    return catalogApps.map((app) => (
      <CatalogCard
        key={app.id}
        icon={app.icon}
        name={app.name}
        id={app.id}
        type={app.type}
        selected={selectedIds.has(app.id)}
        onToggle={toggleCard}
      />
    ))
  }

  const renderContent = () => {
    if (isLoading) {
      return <Spin />
    }

    if (isError) {
      return (
        <Text
          variant="normal"
          text="Не удалось загрузить каталог приложений"
        />
      )
    }

    if (catalogApps.length === 0) {
      return <Empty description="Каталог пока пуст" />
    }

    return catalogList()
  }

  return (
    <>
      <HeroBlock
        title={TEXT_CONSTANTS.TITLE}
        description={TEXT_CONSTANTS.DESCRIPTION}
      />
      <div className={styles.catalogPage}>
        <div className={styles.catalogListContainer}>
          {renderContent()}

          {hasSelected && (
            <FloatBar
              onClick={handleOrder}
              count={selectedApps.length}
              selectedApps={selectedApps}
              onRemove={handleClear}
            />
          )}
        </div>
        <FeatureBanner />
      </div>
    </>
  )
}
