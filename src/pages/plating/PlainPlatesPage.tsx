/**
 * [INPUT]: 依赖 SourceDownloadButton、React Router 新建参数、antd Table/Input/Segmented/Button/Tag/Popconfirm/Modal/Descriptions/Tooltip、@tanstack/react-query、@/api/plating、@/lib/constants、@/lib/format 与 PlainPlateDrawer。
 * [OUTPUT]: 导出素盘管理主页面组件 PlainPlatesPage。
 * [POS]: 提供原图下载。路由 /plating/plain-plates 的素盘主数据管理容器，提供搜索、状态筛选、关联器物数展示、高清预览与新建/编辑/软启停编排。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { SourceDownloadButton } from './SourceDownloadButton'
import {
  CheckCircleOutlined,
  EditOutlined,
  EyeOutlined,
  LinkOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
} from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Descriptions,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Segmented,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { extractErrorMessage } from '@/api/client'
import {
  listPlainPlates,
  plainPlatesQueryKeys,
  platingAssetsQueryKeys,
  updatePlainPlate,
} from '@/api/plating'
import {
  PLAIN_PLATE_STATUS_FILTER_OPTIONS,
  PLAIN_PLATE_STATUS_LABEL,
  VESSEL_SHAPE_SHORT_LABEL,
  VESSEL_TYPE_SHORT_LABEL,
  VESSEL_VIEW_ANGLE_SHORT_LABEL,
} from '@/lib/constants'
import { formatBytes, formatDateTime } from '@/lib/format'
import PlainPlateDrawer from '@/pages/plating/PlainPlateDrawer'
import type { PlainPlateDto, PlainPlateStatus } from '@/types/plating'

type StatusFilter = PlainPlateStatus | 'all'
type StageBackdrop = 'checkerboard' | 'light' | 'dark'

// ============================================================================
// 素盘高清预览弹窗
// ============================================================================

function PreviewPlainPlateModal({
  plate,
  onClose,
}: {
  plate: PlainPlateDto | null
  onClose: () => void
}) {
  const [backdrop, setBackdrop] = useState<StageBackdrop>('checkerboard')

  useEffect(() => {
    if (plate) {
      setBackdrop('checkerboard')
    }
  }, [plate])

  const stageClassName =
    backdrop === 'checkerboard'
      ? 'checkerboard-bg'
      : backdrop === 'dark'
        ? 'checkerboard-dark-bg'
        : undefined
  const stageBgColor = backdrop === 'light' ? '#f7f4ee' : undefined

  return (
    <Modal
      title={
        plate ? (
          <Space size={8} wrap>
            <span>{plate.name}</span>
            <Tag color={plate.status === 'active' ? 'success' : 'default'}>
              {PLAIN_PLATE_STATUS_LABEL[plate.status]}
            </Tag>
          </Space>
        ) : (
          '素盘预览'
        )
      }
      open={Boolean(plate)}
      onCancel={onClose}
      footer={null}
      width={720}
    >
      {plate && (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <a href={plate.imageUrl} target="_blank" rel="noreferrer" style={{ fontSize: 12 }}>
              <LinkOutlined /> 打开素盘原图
            </a>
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

          <div
            className={stageClassName}
            style={{
              height: 300,
              borderRadius: 10,
              border: '1px solid var(--bita-border)',
              backgroundColor: stageBgColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              overflow: 'hidden',
            }}
          >
            <img
              src={plate.imageUrl}
              alt={plate.name}
              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
            />
          </div>

          <Descriptions size="small" column={2} bordered>
            <Descriptions.Item label="标识 code">
              <Typography.Text code copyable>
                {plate.code}
              </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="排序权重">{plate.sortOrder}</Descriptions.Item>
            <Descriptions.Item label="器皿类型">
              {VESSEL_TYPE_SHORT_LABEL[plate.vesselType] ?? plate.vesselType}
            </Descriptions.Item>
            <Descriptions.Item label="外轮廓形状">
              {VESSEL_SHAPE_SHORT_LABEL[plate.shape] ?? plate.shape}
            </Descriptions.Item>
            <Descriptions.Item label="内圈形状">
              {plate.innerShape
                ? (VESSEL_SHAPE_SHORT_LABEL[plate.innerShape] ?? plate.innerShape)
                : '无'}
            </Descriptions.Item>
            <Descriptions.Item label="视角">
              {VESSEL_VIEW_ANGLE_SHORT_LABEL[plate.viewAngle] ?? plate.viewAngle}
            </Descriptions.Item>
            <Descriptions.Item label="图片规格">
              {plate.width} × {plate.height} px · {formatBytes(plate.byteSize)}
            </Descriptions.Item>
            <Descriptions.Item label="关联器物数">{plate.vesselCount} 个</Descriptions.Item>
            <Descriptions.Item label="创建时间">{formatDateTime(plate.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="最近更新">{formatDateTime(plate.updatedAt)}</Descriptions.Item>
          </Descriptions>
        </Space>
      )}
    </Modal>
  )
}

// ============================================================================
// 素盘管理主页面
// ============================================================================

export default function PlainPlatesPage() {
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [params, setParams] = useSearchParams()
  const [drawerOpen, setDrawerOpen] = useState(false)
  useEffect(() => {
    if (params.get('create') !== '1') return
    setDrawerOpen(true)
    const next = new URLSearchParams(params)
    next.delete('create')
    setParams(next, { replace: true })
  }, [params, setParams])
  const [editingPlate, setEditingPlate] = useState<PlainPlateDto | null>(null)
  const [previewPlate, setPreviewPlate] = useState<PlainPlateDto | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim())
    }, 280)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const listQueryParams = {
    status: statusFilter === 'all' ? undefined : statusFilter,
    q: debouncedQuery || undefined,
  }

  const plainPlatesQuery = useQuery({
    queryKey: plainPlatesQueryKeys.list(listQueryParams),
    queryFn: ({ signal }) => listPlainPlates(listQueryParams, signal),
  })

  const toggleStatusMutation = useMutation({
    mutationFn: (plate: PlainPlateDto) => {
      const nextStatus: PlainPlateStatus = plate.status === 'active' ? 'retired' : 'active'
      return updatePlainPlate(plate.id, { status: nextStatus })
    },
    onMutate: (plate) => {
      setTogglingId(plate.id)
    },
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: plainPlatesQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: platingAssetsQueryKeys.all }),
      ])
      message.success(updated.status === 'active' ? '素盘已重新启用' : '素盘已停用')
    },
    onError: (error) => {
      message.error(extractErrorMessage(error, '状态切换失败'))
    },
    onSettled: () => {
      setTogglingId(null)
    },
  })

  const plates = plainPlatesQuery.data ?? []

  const openCreateDrawer = () => {
    setEditingPlate(null)
    setDrawerOpen(true)
  }

  const openEditDrawer = (plate: PlainPlateDto) => {
    setEditingPlate(plate)
    setDrawerOpen(true)
  }

  const columns: ColumnsType<PlainPlateDto> = [
    {
      title: '素盘预览',
      key: 'preview',
      width: 92,
      render: (_, record) => (
        <Tooltip title="点击查看素盘高清预览">
          <div
            role="button"
            tabIndex={0}
            aria-label={`预览素盘 ${record.name}`}
            className="checkerboard-bg"
            onClick={() => setPreviewPlate(record)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setPreviewPlate(record)
              }
            }}
            style={{
              width: 60,
              height: 60,
              borderRadius: 8,
              border: '1px solid var(--bita-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 4,
              cursor: 'pointer',
              overflow: 'hidden',
            }}
          >
            <img
              src={record.imageUrl}
              alt={record.name}
              loading="lazy"
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                filter: record.status === 'active' ? 'none' : 'grayscale(0.5) opacity(0.75)',
              }}
            />
          </div>
        </Tooltip>
      ),
    },
    {
      title: '素盘名称 / 标识',
      key: 'identity',
      width: 240,
      render: (_, record) => (
        <Space direction="vertical" size={2} style={{ maxWidth: 220 }}>
          <Typography.Text strong ellipsis={{ tooltip: record.name }}>
            {record.name}
          </Typography.Text>
          <Typography.Text
            code
            copyable={{ text: record.code }}
            ellipsis={{ tooltip: record.code }}
            style={{ fontSize: 11, maxWidth: 210 }}
          >
            {record.code}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '基础物理参数',
      key: 'params',
      width: 240,
      render: (_, record) => (
        <Space size={[4, 4]} wrap>
          <Tag color="green" style={{ margin: 0, fontSize: 11 }}>
            {VESSEL_TYPE_SHORT_LABEL[record.vesselType] ?? record.vesselType}
          </Tag>
          <Tag style={{ margin: 0, fontSize: 11 }}>
            {VESSEL_SHAPE_SHORT_LABEL[record.shape] ?? record.shape}
          </Tag>
          {record.innerShape && (
            <Tag style={{ margin: 0, fontSize: 11 }}>
              内圈：{VESSEL_SHAPE_SHORT_LABEL[record.innerShape] ?? record.innerShape}
            </Tag>
          )}
          <Tag style={{ margin: 0, fontSize: 11 }}>
            {VESSEL_VIEW_ANGLE_SHORT_LABEL[record.viewAngle] ?? record.viewAngle}
          </Tag>
        </Space>
      ),
    },
    {
      title: '图片规格',
      key: 'dimensions',
      width: 150,
      render: (_, record) => (
        <Space direction="vertical" size={0}>
          <Typography.Text style={{ fontSize: 12 }}>
            {record.width} × {record.height} px
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            {formatBytes(record.byteSize)}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '关联器物数',
      dataIndex: 'vesselCount',
      key: 'vesselCount',
      width: 108,
      align: 'center',
      render: (count: number) => (
        <Tag color={count > 0 ? 'blue' : 'default'} style={{ margin: 0 }}>
          {count} 个
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: PlainPlateStatus) => (
        <Tag color={status === 'active' ? 'success' : 'default'} style={{ margin: 0 }}>
          {PLAIN_PLATE_STATUS_LABEL[status]}
        </Tag>
      ),
    },
    {
      title: '排序',
      dataIndex: 'sortOrder',
      key: 'sortOrder',
      width: 76,
      align: 'right',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 148,
      render: (val: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatDateTime(val)}
        </Typography.Text>
      ),
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 148,
      render: (val: string) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatDateTime(val)}
        </Typography.Text>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 280,
      fixed: 'right',
      render: (_, record) => {
        const isActive = record.status === 'active'
        const isToggling = togglingId === record.id

        return (
          <Space size={4}>
            <Button
              type="link"
              size="small"
              icon={<EyeOutlined />}
              style={{ paddingInline: 4 }}
              onClick={() => setPreviewPlate(record)}
            >
              预览
            </Button>
            <SourceDownloadButton
              url={record.imageUrl}
              filename={`${record.code}_plain`}
              title="下载素盘原图"
            />
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              style={{ paddingInline: 4 }}
              onClick={() => openEditDrawer(record)}
            >
              编辑
            </Button>
            {isActive ? (
              <Popconfirm
                title="确认停用该素盘？"
                description={
                  record.vesselCount > 0
                    ? `停用后新建器物不可再选此素盘，但已关联的 ${record.vesselCount} 个器物将继续正常渲染。`
                    : '停用后新建器物不可再选此素盘，随时可重新启用。'
                }
                okText="确认停用"
                cancelText="取消"
                okButtonProps={{ danger: true, loading: isToggling }}
                onConfirm={() => toggleStatusMutation.mutate(record)}
              >
                <Button
                  type="link"
                  size="small"
                  danger
                  icon={<StopOutlined />}
                  loading={isToggling}
                  style={{ paddingInline: 4 }}
                >
                  停用
                </Button>
              </Popconfirm>
            ) : (
              <Popconfirm
                title="确认重新启用该素盘？"
                description="启用后新建或编辑器物时可再次关联此素盘。"
                okText="重新启用"
                cancelText="取消"
                okButtonProps={{ loading: isToggling }}
                onConfirm={() => toggleStatusMutation.mutate(record)}
              >
                <Button
                  type="link"
                  size="small"
                  icon={<CheckCircleOutlined />}
                  loading={isToggling}
                  style={{ paddingInline: 4 }}
                >
                  启用
                </Button>
              </Popconfirm>
            )}
          </Space>
        )
      },
    },
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {/* 顶部工具栏 */}
      <Card
        style={{ borderColor: 'var(--bita-border)' }}
        styles={{ body: { padding: '14px 20px' } }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Space wrap size={12}>
            <Input
              allowClear
              prefix={<SearchOutlined style={{ color: 'var(--bita-text-secondary)' }} />}
              placeholder="按素盘名称 / code 搜索"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onPressEnter={() => setDebouncedQuery(searchInput.trim())}
              style={{ width: 240 }}
            />

            <Segmented<StatusFilter>
              value={statusFilter}
              onChange={setStatusFilter}
              options={PLAIN_PLATE_STATUS_FILTER_OPTIONS.map((option) => ({
                label: option.label,
                value: option.value,
              }))}
            />
          </Space>

          <Space wrap size={10}>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              共 <strong>{plates.length}</strong> 个素盘
            </Typography.Text>

            <Button
              icon={<ReloadOutlined />}
              loading={plainPlatesQuery.isFetching}
              onClick={() => plainPlatesQuery.refetch()}
            >
              刷新
            </Button>

            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateDrawer}>
              新建素盘
            </Button>
          </Space>
        </div>
      </Card>

      {plainPlatesQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="加载素盘列表失败"
          description={extractErrorMessage(plainPlatesQuery.error)}
          action={
            <Button size="small" onClick={() => plainPlatesQuery.refetch()}>
              重试
            </Button>
          }
        />
      )}

      {/* 素盘管理表格 */}
      <Card
        style={{ borderColor: 'var(--bita-border)' }}
        styles={{ body: { padding: 0 } }}
      >
        <Table<PlainPlateDto>
          rowKey="id"
          columns={columns}
          dataSource={plates}
          loading={plainPlatesQuery.isPending || plainPlatesQuery.isFetching}
          scroll={{ x: 1560 }}
          pagination={{
            defaultPageSize: 20,
            showSizeChanger: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条记录`,
          }}
          locale={{
            emptyText: (
              <Empty
                description={
                  debouncedQuery
                    ? `未找到匹配「${debouncedQuery}」的素盘`
                    : statusFilter === 'retired'
                      ? '暂无已停用素盘'
                      : '暂无素盘数据，点击右上角「新建素盘」创建基础器型底图'
                }
              >
                {!debouncedQuery && statusFilter !== 'retired' && (
                  <Button type="primary" icon={<PlusOutlined />} onClick={openCreateDrawer}>
                    新建首个素盘
                  </Button>
                )}
              </Empty>
            ),
          }}
        />
      </Card>

      <PlainPlateDrawer
        open={drawerOpen}
        editingPlate={editingPlate}
        onClose={() => {
          setDrawerOpen(false)
          setEditingPlate(null)
        }}
        onSaved={(mode) => {
          setDrawerOpen(false)
          setEditingPlate(null)
          if (mode === 'create' && statusFilter === 'retired') {
            setStatusFilter('all')
          }
        }}
      />

      <PreviewPlainPlateModal
        plate={previewPlate}
        onClose={() => setPreviewPlate(null)}
      />
    </Space>
  )
}
