/**
 * [INPUT]: 依赖 React useLayoutEffect/useRef、antd Row/Col/Card/Upload/Button/Tag/Spin、@/api/client、@/lib/constants、@/lib/format 与 @/lib/image-preprocess。
 * [OUTPUT]: 导出通用槽位图片上传组件 SlotImageUploader 与槽位状态工具 createEmptySlotUploadState/revokeSlotPreviewUrls。
 * [POS]: 供素盘新建/编辑抽屉（单槽位 plain）与器物新建/编辑抽屉（双槽位 texture/complete）复用的图片上传与本地透明底预览区块。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { CloudUploadOutlined, ReloadOutlined, UndoOutlined } from '@ant-design/icons'
import { Button, Card, Col, Row, Space, Spin, Tag, Typography, Upload } from 'antd'
import type { UploadProps } from 'antd'
import { useLayoutEffect, useRef } from 'react'
import { extractErrorMessage } from '@/api/client'
import { ALLOWED_ASSET_ACCEPT, PLATING_SLOT_CONFIG_MAP } from '@/lib/constants'
import { formatBytes } from '@/lib/format'
import {
  type PreprocessedPlatingImage,
  preprocessPlatingImageFile,
} from '@/lib/image-preprocess'
import type { PlatingUploadSlot } from '@/types/plating'

export type SlotUploadItemState = {
  preprocessing: boolean
  prepared: PreprocessedPlatingImage | null
  previewUrl: string | null
  error: string | null
}

export type SlotUploadStateMap<TSlot extends PlatingUploadSlot = PlatingUploadSlot> = Record<
  TSlot,
  SlotUploadItemState
>

export function createEmptySlotUploadState<TSlot extends PlatingUploadSlot>(
  slots: readonly TSlot[],
): SlotUploadStateMap<TSlot> {
  const result = {} as SlotUploadStateMap<TSlot>
  for (const slot of slots) {
    result[slot] = { preprocessing: false, prepared: null, previewUrl: null, error: null }
  }
  return result
}

export function revokeSlotPreviewUrls<TSlot extends PlatingUploadSlot>(
  state: SlotUploadStateMap<TSlot>,
): void {
  for (const item of Object.values(state) as SlotUploadItemState[]) {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
  }
}

type SlotImageUploaderProps<TSlot extends PlatingUploadSlot> = {
  slots: readonly TSlot[]
  state: SlotUploadStateMap<TSlot>
  onChangeSlot: (
    slot: TSlot,
    updater: (prev: SlotUploadItemState) => SlotUploadItemState,
  ) => void
  onFileSelected?: (slot: TSlot, file: File) => void
  existingUrls?: Partial<Record<TSlot, string | null>>
  disabled?: boolean
  required?: boolean
}

export default function SlotImageUploader<TSlot extends PlatingUploadSlot>({
  slots,
  state,
  onChangeSlot,
  onFileSelected,
  existingUrls,
  disabled = false,
  required = true,
}: SlotImageUploaderProps<TSlot>) {
  // 抽屉关闭、切换记录或撤销时，丢弃未完成的预处理结果。
  const pending = useRef(new Map<TSlot, File>())
  useLayoutEffect(() => {
    const tasks = pending.current
    return () => tasks.clear()
  }, [])

  const mdSpan = slots.length === 1 ? 24 : slots.length === 2 ? 12 : 8
  const previewHeight = slots.length === 1 ? 180 : 156

  const handleSelectFile =
    (slot: TSlot, generateThumbnail: boolean): UploadProps['beforeUpload'] =>
    async (file) => {
      pending.current.set(slot, file)
      const previousUrl = state[slot].previewUrl
      if (previousUrl) URL.revokeObjectURL(previousUrl)
      onChangeSlot(slot, () => ({
        preprocessing: true,
        prepared: null,
        previewUrl: null,
        error: null,
      }))
      try {
        const prepared = await preprocessPlatingImageFile(file, { generateThumbnail })
        if (pending.current.get(slot) !== file) return false
        const nextUrl = URL.createObjectURL(prepared.file)
        onChangeSlot(slot, (prev) => {
          if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl)
          return {
            preprocessing: false,
            prepared,
            previewUrl: nextUrl,
            error: null,
          }
        })
        onFileSelected?.(slot, file)
      } catch (error) {
        if (pending.current.get(slot) !== file) return false
        onChangeSlot(slot, (prev) => ({
          ...prev,
          preprocessing: false,
          error: extractErrorMessage(error, '图片预处理失败'),
        }))
      } finally {
        if (pending.current.get(slot) === file) pending.current.delete(slot)
      }
      return false
    }

  const handleRevertSlot = (slot: TSlot) => {
    pending.current.delete(slot)
    onChangeSlot(slot, (prev) => {
      if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl)
      return {
        preprocessing: false,
        prepared: null,
        previewUrl: null,
        error: null,
      }
    })
  }

  return (
    <Row gutter={[12, 12]}>
      {slots.map((slot) => {
        const cfg = PLATING_SLOT_CONFIG_MAP[slot]
        const item = state[slot]
        const existingUrl = existingUrls?.[slot] ?? null
        const displayUrl = item.previewUrl || existingUrl
        const isReplaced = Boolean(item.previewUrl && existingUrl)

        return (
          <Col key={slot} xs={24} md={mdSpan}>
            <Card
              size="small"
              style={{
                height: '100%',
                borderColor: item.error
                  ? '#ff4d4f'
                  : item.prepared
                    ? 'var(--bita-primary)'
                    : 'var(--bita-border)',
              }}
              styles={{ body: { padding: 12 } }}
            >
              <Space direction="vertical" size={8} style={{ width: '100%' }}>
                {/* 卡片标题与状态标签 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 4,
                  }}
                >
                  <Typography.Text strong style={{ fontSize: 13 }}>
                    {required && <span style={{ color: '#ff4d4f', marginRight: 3 }}>*</span>}
                    {cfg.title}
                  </Typography.Text>
                  {isReplaced ? (
                    <Tag color="processing" style={{ margin: 0, fontSize: 11 }}>
                      待替换
                    </Tag>
                  ) : item.prepared ? (
                    <Tag color="success" style={{ margin: 0, fontSize: 11 }}>
                      已就绪
                    </Tag>
                  ) : existingUrl ? (
                    <Tag style={{ margin: 0, fontSize: 11 }}>线上图</Tag>
                  ) : null}
                </div>

                {/* 棋盘格预览或上传触发区 */}
                <Upload
                  accept={ALLOWED_ASSET_ACCEPT}
                  maxCount={1}
                  showUploadList={false}
                  beforeUpload={handleSelectFile(slot, cfg.generateThumbnail)}
                  disabled={disabled || item.preprocessing}
                  style={{ display: 'block', width: '100%' }}
                >
                  <div
                    className={displayUrl ? 'checkerboard-bg' : undefined}
                    style={{
                      width: '100%',
                      height: previewHeight,
                      borderRadius: 8,
                      border: `1px dashed ${item.error ? '#ff4d4f' : '#cfd7d1'}`,
                      backgroundColor: displayUrl ? undefined : '#fafbfa',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 10,
                      cursor: disabled ? 'not-allowed' : 'pointer',
                      overflow: 'hidden',
                      position: 'relative',
                      transition: 'border-color 0.2s',
                    }}
                  >
                    {item.preprocessing ? (
                      <Spin size="small" />
                    ) : displayUrl ? (
                      <img
                        src={displayUrl}
                        alt={cfg.title}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    ) : (
                      <Space direction="vertical" size={4} align="center">
                        <CloudUploadOutlined
                          style={{ fontSize: 26, color: 'var(--bita-primary)' }}
                        />
                        <Typography.Text style={{ fontSize: 12 }}>
                          点击选择{cfg.shortLabel}
                        </Typography.Text>
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 11, textAlign: 'center' }}
                        >
                          PNG / WebP / JPG ≤ 5MB
                        </Typography.Text>
                      </Space>
                    )}
                  </div>
                </Upload>

                {/* 文件元信息与操作 */}
                {item.prepared ? (
                  <div style={{ minHeight: 38 }}>
                    <Typography.Text
                      ellipsis={{ tooltip: item.prepared.file.name }}
                      style={{ display: 'block', fontSize: 12 }}
                    >
                      {item.prepared.file.name}
                    </Typography.Text>
                    <Typography.Text type="secondary" style={{ display: 'block', fontSize: 11 }}>
                      {item.prepared.width} × {item.prepared.height} ·{' '}
                      {formatBytes(item.prepared.byteSize)}
                    </Typography.Text>
                    {item.prepared.thumb && (
                      <Typography.Text type="secondary" style={{ display: 'block', fontSize: 11 }}>
                        缩略图 {item.prepared.thumb.width} × {item.prepared.thumb.height} WebP ·{' '}
                        {formatBytes(item.prepared.thumb.byteSize)}
                      </Typography.Text>
                    )}
                  </div>
                ) : (
                  <Typography.Text
                    type="secondary"
                    style={{ display: 'block', fontSize: 11, minHeight: 32 }}
                  >
                    {cfg.description}
                  </Typography.Text>
                )}

                {(displayUrl || (!required && item.error)) && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Upload
                      accept={ALLOWED_ASSET_ACCEPT}
                      maxCount={1}
                      showUploadList={false}
                      beforeUpload={handleSelectFile(slot, cfg.generateThumbnail)}
                      disabled={disabled || item.preprocessing}
                    >
                      <Button size="small" icon={<ReloadOutlined />} disabled={disabled}>
                        重新选择
                      </Button>
                    </Upload>
                    {(isReplaced || item.error) && (
                      <Button
                        size="small"
                        icon={<UndoOutlined />}
                        disabled={disabled}
                        onClick={() => handleRevertSlot(slot)}
                      >
                        撤销
                      </Button>
                    )}
                  </div>
                )}

                {item.error && (
                  <Typography.Text type="danger" style={{ fontSize: 11 }}>
                    {item.error}
                  </Typography.Text>
                )}
              </Space>
            </Card>
          </Col>
        )
      })}
    </Row>
  )
}
