import { memo } from 'react'
import Markdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import styles from './downloaPage.module.less'

const AppDownloadDescription = memo(({ markdown }: { markdown: string }) => (
  <div>
    <p className={styles.descriptionTitle}>Дополнительная информация</p>
    <div className={styles.appDescription}>
      <Markdown remarkPlugins={[remarkGfm, remarkBreaks]} skipHtml>
        {markdown}
      </Markdown>
    </div>
  </div>
))

export default AppDownloadDescription
