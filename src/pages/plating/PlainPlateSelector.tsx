/**
 * [INPUT]: 依赖 antd Select/Alert/Button/Space/Tag/Typography、react-router-dom useNavigate、@/lib/constants 与 @/types/plating。
 * [OUTPUT]: 导出素盘下拉选择器组件 PlainPlateSelector（含缩略图、名称、器型/形状/视角/尺寸展示与已选预览卡）。
 * [POS]: 供新建与编辑器物抽屉复用的主从素盘关联选择器，限制新关联仅可选已启用素盘，已停用的当前素盘仍可回显。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { PlusOutlined } from '@ant-design/icons'
import { Alert, Button, Select, Space, Tag, Typography } from 'antd'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  VESSEL_SHAPE_SHORT_LABEL,
  VESSEL_TYPE_SHORT_LABEL,
  VESSEL_VIEW_ANGLE_SHORT_LABEL,
} from '@/lib/constants'
import type { PlainPlateDto } from '@/types/plating'

type PlainPlateOption = {
  value: string
  label: string
}

type PlainPlateSelectorProps = {
  value?: string
  onChange?: (plainPlateId: string | undefined) => void
  plainPlates: PlainPlateDto[]
  loading?: boolean
  disabled?: boolean
  /** 编辑态下该器物当前已绑定的素盘 ID；若其已停用，仍允许作为当前值可见 */
  currentBoundId?: string | null
  onSelectPlate?: (plate: PlainPlateDto | null) => void
}

function formatPlateAttrs(plate: PlainPlateDto): string {
  const parts = [
    VESSEL_TYPE_SHORT_LABEL[plate.vesselType] ?? plate.vesselType,
    VESSEL_SHAPE_SHORT_LABEL[plate.shape] ?? plate.shape,
    VESSEL_VIEW_ANGLE_SHORT_LABEL[plate.viewAngle] ?? plate.viewAngle,
    `${plate.width}×${plate.height}`,
  ]
  return parts.join(' · ')
}

export default function PlainPlateSelector({
  value,
  onChange,
  plainPlates,
  loading = false,
  disabled = false,
  currentBoundId = null,
  onSelectPlate,
}: PlainPlateSelectorProps) {
  const navigate = useNavigate()

  const plateMap = useMemo(() => {
    const map = new Map<string, PlainPlateDto>()
    for (const plate of plainPlates) {
      map.set(plate.id, plate)
    }
    return map
  }, [plainPlates])

  // 仅展示已启用素盘；若编辑态当前关联的素盘已停用，保留该项以便回显
  const options = useMemo<PlainPlateOption[]>(() => {
    const result: PlainPlateOption[] = []
    for (const plate of plainPlates) {
      const isCurrentRetired = plate.status === 'retired' && plate.id === currentBoundId
      if (plate.status === 'active' || isCurrentRetired) {
        result.push({
          value: plate.id,
          label: `${plate.name} (${plate.code})`,
        })
      }
    }
    return result
  }, [currentBoundId, plainPlates])

  const activeCount = useMemo(
    () => plainPlates.filter((plate) => plate.status === 'active').length,
    [plainPlates],
  )

  const selectedPlate = value ? (plateMap.get(value) ?? null) : null

  return (
    <Space direction="vertical" size={10} style={{ width: '100%' }}>
      {!loading && activeCount === 0 && (
        <Alert
          type="warning"
          showIcon
          message="暂无已启用的素盘"
          description="创建或绑定器物前，请先在「素盘管理」中新建并启用至少一个素盘。"
          action={
            <Button
              size="small"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate('/plating/plain-plates?create=1')}
            >
              去素盘管理新建
            </Button>
          }
        />
      )}

      <Select<string, PlainPlateOption>
        value={value}
        loading={loading}
        disabled={disabled}
        showSearch
        placeholder="请选择关联素盘（支持按名称或 code 搜索）"
        optionFilterProp="label"
        options={options}
        styles={{ popup: { root: { maxHeight: 360 } } }}
        filterOption={(input, option) => {
          const keyword = input.trim().toLowerCase()
          if (!keyword) return true
          const plate = option?.value ? plateMap.get(String(option.value)) : undefined
          if (!plate) return false
          return (
            plate.name.toLowerCase().includes(keyword) ||
            plate.code.toLowerCase().includes(keyword)
          )
        }}
        onChange={(nextId) => {
          onChange?.(nextId)
          onSelectPlate?.(nextId ? (plateMap.get(nextId) ?? null) : null)
        }}
        labelRender={(labelProps) => {
          const plate = plateMap.get(String(labelProps.value))
          if (!plate) return labelProps.label
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
              <div
                className="checkerboard-bg"
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 4,
                  border: '1px solid var(--bita-border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 1,
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                <img
                  src={plate.imageUrl}
                  alt={plate.name}
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>
              <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
                {plate.name}
              </Typography.Text>
              <Typography.Text type="secondary" ellipsis style={{ fontSize: 12 }}>
                {formatPlateAttrs(plate)}
              </Typography.Text>
              {plate.status === 'retired' && (
                <Tag color="default" style={{ margin: 0, fontSize: 11, flexShrink: 0 }}>
                  已停用（当前关联）
                </Tag>
              )}
            </div>
          )
        }}
        optionRender={(option) => {
          const plate = option.value != null ? plateMap.get(String(option.value)) : undefined
          if (!plate) return option.label
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 0' }}>
              <div
                className="checkerboard-bg"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 6,
                  border: '1px solid var(--bita-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 3,
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                <img
                  src={plate.imageUrl}
                  alt={plate.name}
                  loading="lazy"
                  style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                />
              </div>

              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Typography.Text strong ellipsis style={{ fontSize: 13 }}>
                    {plate.name}
                  </Typography.Text>
                  <Typography.Text
                    code
                    style={{ fontSize: 11, margin: 0 }}
                  >
                    {plate.code}
                  </Typography.Text>
                  {plate.status === 'retired' && (
                    <Tag color="default" style={{ margin: 0, fontSize: 11 }}>
                      已停用（当前关联）
                    </Tag>
                  )}
                </div>

                <Space size={[4, 4]} wrap style={{ marginTop: 4 }}>
                  <Tag color="green" style={{ margin: 0, fontSize: 11 }}>
                    {VESSEL_TYPE_SHORT_LABEL[plate.vesselType] ?? plate.vesselType}
                  </Tag>
                  <Tag style={{ margin: 0, fontSize: 11 }}>
                    {VESSEL_SHAPE_SHORT_LABEL[plate.shape] ?? plate.shape}
                  </Tag>
                  {plate.innerShape && (
                    <Tag style={{ margin: 0, fontSize: 11 }}>
                      内圈：{VESSEL_SHAPE_SHORT_LABEL[plate.innerShape] ?? plate.innerShape}
                    </Tag>
                  )}
                  <Tag style={{ margin: 0, fontSize: 11 }}>
                    {VESSEL_VIEW_ANGLE_SHORT_LABEL[plate.viewAngle] ?? plate.viewAngle}
                  </Tag>
                  <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                    {plate.width} × {plate.height} px
                  </Typography.Text>
                </Space>
              </div>
            </div>
          )
        }}
      />

      {selectedPlate && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid var(--bita-border)',
            background: '#f8faf8',
          }}
        >
          <div
            className="checkerboard-bg"
            style={{
              width: 58,
              height: 58,
              borderRadius: 8,
              border: '1px solid var(--bita-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 4,
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            <img
              src={selectedPlate.imageUrl}
              alt={selectedPlate.name}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
          </div>

          <Space direction="vertical" size={4} style={{ minWidth: 0, flex: 1 }}>
            <Space size={6} wrap>
              <Typography.Text strong style={{ fontSize: 13 }}>
                已关联素盘：{selectedPlate.name}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {selectedPlate.width} × {selectedPlate.height} px
              </Typography.Text>
              {selectedPlate.status === 'retired' && (
                <Tag color="warning" style={{ margin: 0, fontSize: 11 }}>
                  该素盘已停用，保留当前关联或可切换为其他启用素盘
                </Tag>
              )}
            </Space>
            <Space size={[4, 4]} wrap>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                自动继承：
              </Typography.Text>
              <Tag color="green" style={{ margin: 0, fontSize: 11 }}>
                器皿：{VESSEL_TYPE_SHORT_LABEL[selectedPlate.vesselType] ?? selectedPlate.vesselType}
              </Tag>
              <Tag style={{ margin: 0, fontSize: 11 }}>
                形状：{VESSEL_SHAPE_SHORT_LABEL[selectedPlate.shape] ?? selectedPlate.shape}
              </Tag>
              <Tag style={{ margin: 0, fontSize: 11 }}>
                内圈：
                {selectedPlate.innerShape
                  ? (VESSEL_SHAPE_SHORT_LABEL[selectedPlate.innerShape] ?? selectedPlate.innerShape)
                  : '无'}
              </Tag>
              <Tag style={{ margin: 0, fontSize: 11 }}>
                视角：{VESSEL_VIEW_ANGLE_SHORT_LABEL[selectedPlate.viewAngle] ?? selectedPlate.viewAngle}
              </Tag>
            </Space>
          </Space>
        </div>
      )}
    </Space>
  )
}
