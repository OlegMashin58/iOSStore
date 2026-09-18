import { Text } from '@shared/ui'
import { CONTACT_BUTTONS, PHONE_OPTIONS } from './config/consts'
import { LinkButton, PhoneTag } from './ui'
import { Divider } from 'antd'

import styles from './contactBanner.module.less'

export const ContactBanner = () => {
  const renderSocialButtons = () => {
    return CONTACT_BUTTONS.map((item) => (
      <LinkButton
        key={item.key}
        icon={item.icon}
        link={item.link}
        gradient={item.gradient}
        socialName={item.socialName}
        description={item.description}
      />
    ))
  }

  const renderPhoneTags = () => {
    return PHONE_OPTIONS.map((phone) => (
      <PhoneTag
        key={phone.id}
        id={phone.id}
        number={phone.number}
        label={phone.label}
      />
    ))
  }

  return (
    <div className={styles.contactBannerContainer}>
      <div className={styles.textContainer}>
        <Text variant="hero" text={'Есть вопросы?'} />

        <Text
          variant="normal"
          text={'Я всегда на связи и готов ответить на ваши вопросы.'}
        />
      </div>

      <div className={styles.phonesContainer}>{renderPhoneTags()}</div>

      <Divider>СВЯЗАТЬСЯ СО МНОЙ</Divider>

      <div className={styles.socialButtonsContainer}>
        {renderSocialButtons()}
      </div>
    </div>
  )
}
