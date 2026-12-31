/**
 * [INPUT]: 依赖 antd、DownloadOutlined、React 与 @/lib/download。
 * [OUTPUT]: 导出 SourceDownloadButton，提供单图下载或下拉菜单，显示下载状态与失败提示。
 * [POS]: 素盘表格、器物表格与三图预览共用的原图下载入口。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { DownloadOutlined } from '@ant-design/icons'
import { App, Button, Dropdown } from 'antd'
import { useState } from 'react'
import { downloadRemoteFile } from '@/lib/download'

interface Source {
  url: string | null
  filename: string
  title: string
}

type Props = Source | { sources: Source[] }

export function SourceDownloadButton(props: Props) {
  const [loading, setLoading] = useState(false)
  const { message } = App.useApp()

  async function download({ url, filename }: Source) {
    if (!url || loading) return
    setLoading(true)
    try {
      await downloadRemoteFile(url, filename)
    } catch (error) {
      const href = URL.canParse(url, location.href) ? new URL(url, location.href) : null
      message.warning(
        <div>
          {error instanceof Error ? error.message : '下载失败'}
          {href && /^https?:$/.test(href.protocol) && (
            <div><a href={href.href} target="_blank" rel="noreferrer">打开原图</a></div>
          )}
        </div>,
        8,
      )
    } finally {
      setLoading(false)
    }
  }

  const sources = 'sources' in props ? props.sources : null
  const button = (
    <Button
      type="link"
      size="small"
      title={'title' in props ? props.title : '下载原图'}
      icon={<DownloadOutlined />}
      style={{ paddingInline: 4 }}
      disabled={'url' in props && !props.url}
      loading={loading}
      onClick={'url' in props ? () => download(props) : undefined}
    >
      下载
    </Button>
  )

  if (!sources) return button
  return (
    <Dropdown
      trigger={['click']}
      disabled={loading}
      menu={{
        items: sources.map((source) => ({
          key: source.filename,
          label: source.title,
          disabled: !source.url,
          onClick: () => download(source),
        })),
      }}
    >
      {button}
    </Dropdown>
  )
}
