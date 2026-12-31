/**
 * [INPUT]: 依赖 SourceDownloadButton、antd Modal/Tabs/Row/Col/Card/Segmented/Slider/Switch/Descriptions、@/lib/constants 与 @/lib/format。
 * [OUTPUT]: 导出三图高清预览与模拟摆盘弹窗组件 PreviewPlateModal。
 * [POS]: 提供原图下载。展示关联素盘图、纹理图与完整盘三张高清图及器物元信息（含关联素盘名称），并提供轻量模拟食物摆盘预览标签页。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { SourceDownloadButton } from './SourceDownloadButton'
import { LinkOutlined } from '@ant-design/icons'
import {
  Card,
  Col,
  Descriptions,
  Empty,
  Modal,
  Row,
  Segmented,
  Slider,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
} from 'antd'
import { useEffect, useState } from 'react'
import {
  PLATING_STATUS_LABEL,
  VESSEL_COMPLEXITY_SHORT_LABEL,
  VESSEL_MATERIAL_SHORT_LABEL,
  VESSEL_PATTERN_SHORT_LABEL,
  VESSEL_PLACEMENT_SHORT_LABEL,
  VESSEL_SHAPE_SHORT_LABEL,
  VESSEL_STYLE_SHORT_LABEL,
  VESSEL_TYPE_SHORT_LABEL,
} from '@/lib/constants'
import { formatBytes, formatDateTime } from '@/lib/format'
import type { PlatingAssetDto } from '@/types/plating'

type PreviewPlateModalProps = {
  asset: PlatingAssetDto | null
  onClose: () => void
}

type StageBackdrop = 'checkerboard' | 'light' | 'dark'
type MockLayer = 'complete' | 'plain'

function ColorDot({ hex, label }: { hex: string; label: string }) {
  return (
    <Space size={6} align="center">
      <span
        style={{
          display: 'inline-block',
          width: 14,
          height: 14,
          borderRadius: '50%',
          backgroundColor: hex,
          border: '1px solid rgba(28, 36, 31, 0.22)',
          verticalAlign: 'middle',
        }}
      />
      <Typography.Text style={{ fontSize: 12 }}>
        {label} <code>{hex}</code>
      </Typography.Text>
    </Space>
  )
}

export default function PreviewPlateModal({ asset, onClose }: PreviewPlateModalProps) {
  const [activeTab, setActiveTab] = useState<'images' | 'mock'>('images')
  const [backdrop, setBackdrop] = useState<StageBackdrop>('checkerboard')
  const [showFoodMock, setShowFoodMock] = useState(true)
  const [foodScale, setFoodScale] = useState(58)
  const [mockLayer, setMockLayer] = useState<MockLayer>('complete')

  useEffect(() => {
    if (asset) {
      setActiveTab('images')
      setBackdrop('checkerboard')
      setShowFoodMock(true)
      setFoodScale(58)
      setMockLayer('complete')
    }
  }, [asset])

  const stageClassName =
    backdrop === 'checkerboard'
      ? 'checkerboard-bg'
      : backdrop === 'dark'
        ? 'checkerboard-dark-bg'
        : undefined

  const stageBgColor = backdrop === 'light' ? '#f7f4ee' : undefined

  const threeSlots = asset
    ? [
        {
          key: 'plain',
          title: `素盘图 · ${asset.plainPlateName}`,
          url: asset.plainImageUrl,
        },
        { key: 'texture', title: '纹理图（texture）', url: asset.textureImageUrl },
        { key: 'complete', title: '完整盘子图（complete）', url: asset.imageUrl },
      ]
    : []

  const mockSrc = asset
    ? mockLayer === 'plain'
      ? asset.plainImageUrl
      : asset.imageUrl
    : ''

  const meta = asset?.meta ?? {}
  const styles = Array.isArray(meta.style) ? meta.style : []
  const themeLight = meta.themePrimaryColor?.light
  const themeDark = meta.themePrimaryColor?.dark

  return (
    <Modal
      title={
        asset ? (
          <Space size={8} wrap>
            <span>{asset.name}</span>
            {asset.nameEn && (
              <Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: 400 }}>
                {asset.nameEn}
              </Typography.Text>
            )}
            <Tag color={asset.status === 'published' ? 'success' : 'default'}>
              {PLATING_STATUS_LABEL[asset.status]}
            </Tag>
          </Space>
        ) : (
          '盘子预览'
        )
      }
      open={Boolean(asset)}
      onCancel={onClose}
      footer={null}
      width={860}
    >
      {asset && (
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as 'images' | 'mock')}
          items={[
            {
              key: 'images',
              label: '三图高清预览',
              children: (
                <Space direction="vertical" size={16} style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      素盘、纹理与完整盘子三张独立高清原图对照
                    </Typography.Text>
                    <Segmented<StageBackdrop>
                      size="small"
                      value={backdrop}
                      onChange={setBackdrop}
                      options={[
                        { label: '透明棋盘格', value: 'checkerboard' },
                        { label: '浅色桌面', value: 'light' },
                        { label: '深色桌面', value: 'dark' },
                      ]}
                    />
                  </div>

                  <Row gutter={[12, 12]}>
                    {threeSlots.map((slot) => (
                      <Col key={slot.key} xs={24} md={8}>
                        <Card
                          size="small"
                          title={<span style={{ fontSize: 13 }}>{slot.title}</span>}
                          extra={
                            slot.url ? (
                              <Space size={4}>
                                <a
                                  href={slot.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ fontSize: 12 }}
                                >
                                  <LinkOutlined /> 原图
                                </a>
                                <SourceDownloadButton
                                  url={slot.url}
                                  filename={`${asset.code}_${slot.key}`}
                                  title={`下载${slot.title}`}
                                />
                              </Space>
                            ) : (
                              <Tag color="warning" style={{ margin: 0, fontSize: 11 }}>
                                缺失
                              </Tag>
                            )
                          }
                          style={{ borderColor: 'var(--bita-border)' }}
                          styles={{ body: { padding: 10 } }}
                        >
                          <div
                            className={stageClassName}
                            style={{
                              height: 210,
                              borderRadius: 8,
                              border: '1px solid var(--bita-border)',
                              backgroundColor: stageBgColor,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 12,
                              overflow: 'hidden',
                            }}
                          >
                            {slot.url ? (
                              <img
                                src={slot.url}
                                alt={slot.title}
                                style={{
                                  maxWidth: '100%',
                                  maxHeight: '100%',
                                  objectFit: 'contain',
                                }}
                              />
                            ) : (
                              <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="暂无图片"
                              />
                            )}
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>

                  <Descriptions size="small" column={2} bordered>
                    <Descriptions.Item label="标识 code">
                      <Typography.Text code copyable>
                        {asset.code}
                      </Typography.Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="关联素盘">
                      <Tag color="blue" style={{ margin: 0 }}>
                        {asset.plainPlateName}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="排序权重">{asset.sortOrder}</Descriptions.Item>
                    <Descriptions.Item label="完整盘尺寸 / 大小">
                      {asset.width} × {asset.height} px · {formatBytes(asset.byteSize)}
                    </Descriptions.Item>
                    <Descriptions.Item label="器皿 / 形状 / 材质">
                      {[
                        meta.vesselType
                          ? (VESSEL_TYPE_SHORT_LABEL[meta.vesselType] ?? meta.vesselType)
                          : null,
                        meta.shape ? (VESSEL_SHAPE_SHORT_LABEL[meta.shape] ?? meta.shape) : null,
                        meta.material
                          ? (VESSEL_MATERIAL_SHORT_LABEL[meta.material] ?? meta.material)
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="主题主色">
                      {themeLight || themeDark ? (
                        <Space size={12} wrap>
                          {themeLight && <ColorDot hex={themeLight} label="浅" />}
                          {themeDark && <ColorDot hex={themeDark} label="深" />}
                        </Space>
                      ) : (
                        '-'
                      )}
                    </Descriptions.Item>
                    <Descriptions.Item label="花纹 / 分布 / 复杂度">
                      {[
                        meta.pattern
                          ? (VESSEL_PATTERN_SHORT_LABEL[meta.pattern] ?? meta.pattern)
                          : null,
                        meta.patternPlacement
                          ? (VESSEL_PLACEMENT_SHORT_LABEL[meta.patternPlacement] ??
                            meta.patternPlacement)
                          : null,
                        meta.visualComplexity
                          ? (VESSEL_COMPLEXITY_SHORT_LABEL[meta.visualComplexity] ??
                            meta.visualComplexity)
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="风格标签" span={2}>
                      {styles.length > 0 ? (
                        <Space size={[4, 4]} wrap>
                          {styles.map((item) => (
                            <Tag key={item} style={{ margin: 0 }}>
                              {VESSEL_STYLE_SHORT_LABEL[item] ?? item}
                            </Tag>
                          ))}
                        </Space>
                      ) : (
                        '-'
                      )}
                    </Descriptions.Item>
                    <Descriptions.Item label="创建时间">
                      {formatDateTime(asset.createdAt)}
                    </Descriptions.Item>
                    <Descriptions.Item label="上传时间">
                      {formatDateTime(asset.uploadedAt)}
                    </Descriptions.Item>
                    <Descriptions.Item label="发布时间">
                      {formatDateTime(asset.publishedAt)}
                    </Descriptions.Item>
                    <Descriptions.Item label="最近更新">
                      {formatDateTime(asset.updatedAt)}
                    </Descriptions.Item>
                  </Descriptions>
                </Space>
              ),
            },
            {
              key: 'mock',
              label: '模拟食物摆盘预览',
              children: (
                <Space direction="vertical" size={14} style={{ width: '100%' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '10px 14px',
                      background: '#f8faf8',
                      border: '1px solid var(--bita-border)',
                      borderRadius: 10,
                    }}
                  >
                    <Space size={10} wrap>
                      <Segmented<StageBackdrop>
                        size="small"
                        value={backdrop}
                        onChange={setBackdrop}
                        options={[
                          { label: '透明棋盘格', value: 'checkerboard' },
                          { label: '浅色桌面', value: 'light' },
                          { label: '深色桌面', value: 'dark' },
                        ]}
                      />

                      <Segmented<MockLayer>
                        size="small"
                        value={mockLayer}
                        onChange={setMockLayer}
                        options={[
                          { label: '完整盘', value: 'complete' },
                          { label: '素盘', value: 'plain' },
                        ]}
                      />
                    </Space>

                    <Space size={12} align="center">
                      <Space size={6}>
                        <Typography.Text style={{ fontSize: 13 }}>模拟食物</Typography.Text>
                        <Switch size="small" checked={showFoodMock} onChange={setShowFoodMock} />
                      </Space>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 165 }}>
                        <Typography.Text type="secondary" style={{ fontSize: 12, flexShrink: 0 }}>
                          比例 {foodScale}%
                        </Typography.Text>
                        <Slider
                          min={30}
                          max={90}
                          value={foodScale}
                          disabled={!showFoodMock}
                          onChange={setFoodScale}
                          style={{ flex: 1, margin: 0 }}
                        />
                      </div>
                    </Space>
                  </div>

                  <div
                    className={stageClassName}
                    style={{
                      position: 'relative',
                      height: 380,
                      borderRadius: 12,
                      border: '1px solid var(--bita-border)',
                      backgroundColor: stageBgColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      padding: 20,
                    }}
                  >
                    <img
                      src={mockSrc}
                      alt={asset.name}
                      style={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain',
                        userSelect: 'none',
                      }}
                    />

                    {showFoodMock && (
                      <img
                        src="/mock-food-preview.png"
                        alt="模拟食物预览"
                        draggable={false}
                        style={{
                          position: 'absolute',
                          width: `${foodScale * 0.82}%`,
                          height: `${foodScale * 0.82}%`,
                          maxWidth: 310,
                          maxHeight: 310,
                          objectFit: 'contain',
                          pointerEvents: 'none',
                          userSelect: 'none',
                          filter: 'drop-shadow(0 8px 14px rgba(28, 36, 31, 0.24))',
                        }}
                      />
                    )}
                  </div>
                </Space>
              ),
            },
          ]}
        />
      )}
    </Modal>
  )
}
