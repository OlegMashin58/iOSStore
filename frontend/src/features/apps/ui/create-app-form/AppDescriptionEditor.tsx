import {
  BoldOutlined,
  ItalicOutlined,
  LinkOutlined,
  OrderedListOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons'
import Image from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { Markdown } from '@tiptap/markdown'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Button, Input, Popover, Space } from 'antd'
import { useEffect, useRef, useState } from 'react'
import styles from './appDescriptionEditor.module.less'

interface AppDescriptionEditorProps {
  id?: string
  value?: string
  onChange?: (markdown: string) => void
}

const extensions = [
  StarterKit.configure({
    link: { openOnClick: false, defaultProtocol: 'https' },
    underline: false,
  }),
  Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
  Image,
  TableKit,
  TaskList,
  TaskItem.configure({ nested: true }),
]

const AppDescriptionEditor = ({
  id,
  value = '',
  onChange,
}: AppDescriptionEditorProps) => {
  const currentValue = useRef(value)
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkDraft, setLinkDraft] = useState('')
  const [linkError, setLinkError] = useState(false)

  const editor = useEditor({
    extensions,
    content: value,
    contentType: 'markdown',
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        class: styles.editable,
        role: 'textbox',
        'aria-label': 'Дополнительная информация',
        'aria-multiline': 'true',
      },
    },
    onUpdate: ({ editor }) => {
      const markdown = editor.isEmpty ? '' : editor.getMarkdown()
      currentValue.current = markdown
      onChange?.(markdown)
    },
  })

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold'),
      italic: editor?.isActive('italic'),
      bulletList: editor?.isActive('bulletList'),
      orderedList: editor?.isActive('orderedList'),
      link: editor?.isActive('link'),
    }),
  })

  useEffect(() => {
    if (editor && currentValue.current !== value) {
      editor.commands.setContent(value, {
        contentType: 'markdown',
        emitUpdate: false,
      })
      currentValue.current = value
    }
  }, [editor, value])

  if (!editor) return null

  const applyLink = () => {
    const draft = linkDraft.trim()
    if (!draft) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      setLinkOpen(false)
      return
    }

    let href: string
    try {
      const url = new URL(
        /^[a-z][a-z\d+.-]*:/i.test(draft) ? draft : `https://${draft}`,
      )
      if (
        /\s/.test(draft) ||
        (url.protocol !== 'https:' && url.protocol !== 'http:')
      ) {
        setLinkError(true)
        return
      }
      href = url.href
    } catch {
      setLinkError(true)
      return
    }

    const chain = editor.chain().focus().extendMarkRange('link')
    if (editor.state.selection.empty && !editor.isActive('link')) {
      chain.insertContent({
        type: 'text',
        text: href,
        marks: [{ type: 'link', attrs: { href } }],
      })
    } else {
      chain.setLink({ href })
    }
    chain.run()
    setLinkOpen(false)
  }

  const buttons = [
    {
      key: 'bold',
      label: 'Жирный',
      icon: <BoldOutlined />,
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      key: 'italic',
      label: 'Курсив',
      icon: <ItalicOutlined />,
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      key: 'bulletList',
      label: 'Маркированный список',
      icon: <UnorderedListOutlined />,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      key: 'orderedList',
      label: 'Нумерованный список',
      icon: <OrderedListOutlined />,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
  ] as const

  return (
    <div className={styles.editor}>
      <div
        className={styles.toolbar}
        role="group"
        aria-label="Форматирование текста"
      >
        {buttons.map(({ key, label, icon, run }) => (
          <button
            type="button"
            className={styles.toolButton}
            key={key}
            aria-label={label}
            title={label}
            aria-pressed={Boolean(active?.[key])}
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
          >
            {icon}
          </button>
        ))}
        <Popover
          trigger="click"
          placement="bottomLeft"
          open={linkOpen}
          onOpenChange={(open) => {
            if (open) {
              const { href } = editor.getAttributes('link')
              setLinkDraft(typeof href === 'string' ? href : '')
              setLinkError(false)
            }
            setLinkOpen(open)
          }}
          title="Ссылка"
          content={
            <div className={styles.linkForm}>
              <Space.Compact>
                <Input
                  aria-label="Адрес ссылки"
                  placeholder="https://"
                  value={linkDraft}
                  status={linkError ? 'error' : undefined}
                  onChange={(event) => {
                    setLinkDraft(event.target.value)
                    setLinkError(false)
                  }}
                  onPressEnter={(event) => {
                    event.preventDefault()
                    applyLink()
                  }}
                />
                <Button onClick={applyLink}>Готово</Button>
              </Space.Compact>
              {linkError && <span role="alert">Введите адрес сайта</span>}
            </div>
          }
        >
          <button
            type="button"
            className={styles.toolButton}
            aria-label="Ссылка"
            title="Ссылка"
            aria-expanded={linkOpen}
            aria-pressed={Boolean(active?.link)}
            onMouseDown={(event) => event.preventDefault()}
          >
            <LinkOutlined />
          </button>
        </Popover>
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}

export default AppDescriptionEditor
