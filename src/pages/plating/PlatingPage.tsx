/**
 * [INPUT]: 依赖 SourceDownloadButton、antd Table/Input/Segmented/Button/Tag/Popconfirm/Tooltip、@tanstack/react-query、@/api/plating、@/lib/constants、@/lib/format 与同目录抽屉/弹窗组件。
 * [OUTPUT]: 导出器物管理主页面组件 PlatingPage。
 * [POS]: 提供完整盘、纹理与关联素盘下载菜单。路由 /plating/vessels 的器物管理表格，提供搜索、状态筛选、关联素盘名称、三图状态与关键参数一览，以及新建/编辑抽屉和三图预览弹窗编排。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { SourceDownloadButton } from './SourceDownloadButton'
import {
  CheckCircleOutlined,
  EditOutlined,
  EyeOutlined,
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
  Empty,
  Input,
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
import { extractErrorMessage } from '@/api/client'
import {
  listPlatingAssets,
  platingAssetsQueryKeys,
  updatePlatingAsset,
} from '@/api/plating'
import {
  PLATING_STATUS_FILTER_OPTIONS,
  PLATING_STATUS_LABEL,
  VESSEL_MATERIAL_SHORT_LABEL,
  VESSEL_SHAPE_SHORT_LABEL,
  VESSEL_STYLE_SHORT_LABEL,
  VESSEL_TYPE_SHORT_LABEL,
} from '@/lib/constants'
import { formatDateTime } from '@/lib/format'
import CreatePlateDrawer from '@/pages/plating/CreatePlateDrawer'
import EditPlateDrawer from '@/pages/plating/EditPlateDrawer'
import PreviewPlateModal from '@/pages/plating/PreviewPlateModal'
import type { PlatingAssetDto, PlatingAssetStatus } from '@/types/plating'

type StatusFilter = PlatingAssetStatus | 'all'

// ============================================================================
// 表格单元格辅助组件：三图缩略状态与主题色圆点
// ============================================================================

function MiniSlotThumb({
  label,
  url,
  onClick,
}: {
  label: string
  url: string | null
  onClick: () => void
}) {
  return (
    <Tooltip title={url ? `${label}：已上传（点击查看三图）` : `${label}：缺失`}>
      <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            onClick()
          }
        }}
        className={url ? 'checkerboard-bg' : undefined}
        style={{
          width: 30,
          height: 30,
          borderRadius: 6,
          border: `1px solid ${url ? '#c6d9cd' : '#ffd591'}`,
          backgroundColor: url ? undefined : '#fffbe6',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 2,
          cursor: 'pointer',
          overflow: 'hidden',
        }}
      >
        {url ? (
          <img
            src={url}
            alt={label}
            loading="lazy"
            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          />
        ) : (
          <span style={{ fontSize: 10, color: '#d48806' }}>缺</span>
        )}
      </div>
    </Tooltip>
  )
}

function ThemeColorDots({ light, dark }: { light?: string; dark?: string }) {
  if (!light && !dark) return null
  return (
    <Tooltip title={`主题色：浅 ${light ?? '-'} / 深 ${dark ?? '-'}`}>
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '1px 5px',
          borderRadius: 999,
          border: '1px solid var(--bita-border)',
          background: '#fafbfa',
          verticalAlign: 'middle',
        }}
      >
        {light && (
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              backgroundColor: light,
              border: '1px solid rgba(28, 36, 31, 0.2)',
            }}
          />
        )}
        {dark && (
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: '50%',
              backgroundColor: dark,
              border: '1px solid rgba(28, 36, 31, 0.2)',
            }}
          />
        )}
      </span>
    </Tooltip>
  )
}

// ============================================================================
// 器物管理主页面
// ============================================================================

export default function PlatingPage() {
  const queryClient = useQueryClient()
  const { message } = AntdApp.useApp()

  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [editingAsset, setEditingAsset] = useState<PlatingAssetDto | null>(null)
  const [previewAsset, setPreviewAsset] = useState<PlatingAssetDto | null>(null)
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

  const assetsQuery = useQuery({
    queryKey: platingAssetsQueryKeys.list(listQueryParams),
    queryFn: ({ signal }) => listPlatingAssets(listQueryParams, signal),
  })

  const toggleStatusMutation = useMutation({
    mutationFn: (asset: PlatingAssetDto) => {
      const nextStatus: PlatingAssetStatus =
        asset.status === 'published' ? 'retired' : 'published'
      return updatePlatingAsset(asset.id, { status: nextStatus })
    },
    onMutate: (asset) => {
      setTogglingId(asset.id)
    },
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: platingAssetsQueryKeys.all })
      message.success(updated.status === 'published' ? '器物已重新上架' : '器物已下架')
    },
    onError: (error) => {
      message.error(extractErrorMessage(error, '状态切换失败'))
    },
    onSettled: () => {
      setTogglingId(null)
    },
  })

  const assets = assetsQuery.data ?? []

  const columns: ColumnsType<PlatingAssetDto> = [
    {
      title: '器物预览',
      key: 'preview',
      width: 92,
      render: (_, record) => {
        const src = record.thumbUrl || record.imageUrl
        return (
          <Tooltip title="点击查看三图高清预览">
            <div
              role="button"
              tabIndex={0}
              aria-label={`预览器物 ${record.name}`}
              className="checkerboard-bg"
              onClick={() => setPreviewAsset(record)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setPreviewAsset(record)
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
                src={src}
                alt={record.name}
                loading="lazy"
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                  filter: record.status === 'published' ? 'none' : 'grayscale(0.5) opacity(0.75)',
                }}
              />
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: '器物名称 / 标识',
      key: 'identity',
      width: 220,
      render: (_, record) => (
        <Space direction="vertical" size={2} style={{ maxWidth: 200 }}>
          <Typography.Text strong ellipsis={{ tooltip: record.name }}>
            {record.name}
          </Typography.Text>
          {record.nameEn && (
            <Typography.Text
              type="secondary"
              ellipsis={{ tooltip: record.nameEn }}
              style={{ fontSize: 12 }}
            >
              {record.nameEn}
            </Typography.Text>
          )}
          <Typography.Text
            code
            copyable={{ text: record.code }}
            ellipsis={{ tooltip: record.code }}
            style={{ fontSize: 11, maxWidth: 196 }}
          >
            {record.code}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '三图状态 / 关联素盘',
      key: 'threeImages',
      width: 180,
      render: (_, record) => {
        const readyCount = [
          record.plainImageUrl,
          record.textureImageUrl,
          record.imageUrl,
        ].filter(Boolean).length
        const allReady = readyCount === 3

        return (
          <Space direction="vertical" size={6}>
            <Space size={6}>
              <MiniSlotThumb
                label="素盘"
                url={record.plainImageUrl}
                onClick={() => setPreviewAsset(record)}
              />
              <MiniSlotThumb
                label="纹理"
                url={record.textureImageUrl}
                onClick={() => setPreviewAsset(record)}
              />
              <MiniSlotThumb
                label="完整盘"
                url={record.thumbUrl || record.imageUrl}
                onClick={() => setPreviewAsset(record)}
              />
            </Space>
            <Typography.Text
              ellipsis={{ tooltip: record.plainPlateName }}
              style={{ maxWidth: 148 }}
            >
              {record.plainPlateName}
            </Typography.Text>
            <Tag color={allReady ? 'success' : 'warning'} style={{ margin: 0, fontSize: 11 }}>
              {allReady ? '素/纹/全 齐全' : `缺图 ${readyCount}/3`}
            </Tag>
          </Space>
        )
      },
    },
    {
      title: '关键参数',
      key: 'params',
      width: 240,
      render: (_, record) => {
        const meta = record.meta ?? {}
        const styles = Array.isArray(meta.style) ? meta.style : []
        const visibleStyles = styles.slice(0, 3)
        const extraStyleCount = styles.length - visibleStyles.length

        return (
          <Space direction="vertical" size={6}>
            <Space size={[4, 4]} wrap>
              {meta.vesselType && (
                <Tag color="green" style={{ margin: 0, fontSize: 11 }}>
                  {VESSEL_TYPE_SHORT_LABEL[meta.vesselType] ?? meta.vesselType}
                </Tag>
              )}
              {meta.shape && (
                <Tag style={{ margin: 0, fontSize: 11 }}>
                  {VESSEL_SHAPE_SHORT_LABEL[meta.shape] ?? meta.shape}
                </Tag>
              )}
              {meta.material && (
                <Tag style={{ margin: 0, fontSize: 11 }}>
                  {VESSEL_MATERIAL_SHORT_LABEL[meta.material] ?? meta.material}
                </Tag>
              )}
              <ThemeColorDots
                light={meta.themePrimaryColor?.light}
                dark={meta.themePrimaryColor?.dark}
              />
            </Space>

            {styles.length > 0 && (
              <Space size={[4, 4]} wrap>
                {visibleStyles.map((item) => (
                  <Tag key={item} color="blue" bordered={false} style={{ margin: 0, fontSize: 11 }}>
                    {VESSEL_STYLE_SHORT_LABEL[item] ?? item}
                  </Tag>
                ))}
                {extraStyleCount > 0 && (
                  <Tooltip title={styles.join('、')}>
                    <Tag bordered={false} style={{ margin: 0, fontSize: 11 }}>
                      +{extraStyleCount}
                    </Tag>
                  </Tooltip>
                )}
              </Space>
            )}
          </Space>
        )
      },
    },
    {
      title: 'Pro 限定',
      key: 'isPro',
      width: 88,
      align: 'center',
      render: (_, record) =>
        record.meta?.isPro === true ? (
          <Tag color="gold" style={{ margin: 0 }}>
            Pro
          </Tag>
        ) : (
          <Tag style={{ margin: 0 }}>免费</Tag>
        ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: PlatingAssetStatus) => (
        <Tag color={status === 'published' ? 'success' : 'default'} style={{ margin: 0 }}>
          {PLATING_STATUS_LABEL[status]}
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
      title: '上传时间',
      dataIndex: 'uploadedAt',
      key: 'uploadedAt',
      width: 148,
      render: (val: string | null) => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatDateTime(val)}
        </Typography.Text>
      ),
    },
    {
      title: '发布时间',
      dataIndex: 'publishedAt',
      key: 'publishedAt',
      width: 148,
      render: (val: string | null) => (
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
        const isPublished = record.status === 'published'
        const isToggling = togglingId === record.id

        return (
          <Space size={4}>
            <Button
              type="link"
              size="small"
              icon={<EyeOutlined />}
              style={{ paddingInline: 4 }}
              onClick={() => setPreviewAsset(record)}
            >
              预览
            </Button>
            <SourceDownloadButton
              sources={[
                { title: '下载完整盘', url: record.imageUrl, filename: `${record.code}_complete` },
                { title: '下载纹理', url: record.textureImageUrl, filename: `${record.code}_texture` },
                { title: '下载关联素盘', url: record.plainImageUrl, filename: `${record.code}_plain` },
              ]}
            />
            <Button
              type="link"
              size="small"
              icon={<EditOutlined />}
              style={{ paddingInline: 4 }}
              onClick={() => setEditingAsset(record)}
            >
              编辑
            </Button>
            {isPublished ? (
              <Popconfirm
                title="确认下架该器物？"
                description="下架后新用户无法选择，但不影响已有食谱显示。"
                okText="确认下架"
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
                  下架
                </Button>
              </Popconfirm>
            ) : (
              <Popconfirm
                title="确认重新上架该器物？"
                description="重新上架后前端目录将立即包含此器物。"
                okText="重新上架"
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
                  重新上架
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
              placeholder="按器物名称 / code 搜索"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onPressEnter={() => setDebouncedQuery(searchInput.trim())}
              style={{ width: 240 }}
            />

            <Segmented<StatusFilter>
              value={statusFilter}
              onChange={setStatusFilter}
              options={PLATING_STATUS_FILTER_OPTIONS.map((option) => ({
                label: option.label,
                value: option.value,
              }))}
            />
          </Space>

          <Space wrap size={10}>
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              共 <strong>{assets.length}</strong> 件器物
            </Typography.Text>

            <Button
              icon={<ReloadOutlined />}
              loading={assetsQuery.isFetching}
              onClick={() => assetsQuery.refetch()}
            >
              刷新
            </Button>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setCreateOpen(true)}
            >
              新建器物
            </Button>
          </Space>
        </div>
      </Card>

      {assetsQuery.isError && (
        <Alert
          type="error"
          showIcon
          message="加载器物列表失败"
          description={extractErrorMessage(assetsQuery.error)}
          action={
            <Button size="small" onClick={() => assetsQuery.refetch()}>
              重试
            </Button>
          }
        />
      )}

      {/* 器物管理表格 */}
      <Card
        style={{ borderColor: 'var(--bita-border)' }}
        styles={{ body: { padding: 0 } }}
      >
        <Table<PlatingAssetDto>
          rowKey="id"
          columns={columns}
          dataSource={assets}
          loading={assetsQuery.isPending || assetsQuery.isFetching}
          scroll={{ x: 1720 }}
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
                    ? `未找到匹配「${debouncedQuery}」的器物`
                    : statusFilter === 'retired'
                      ? '暂无已下架器物'
                      : '暂无器物数据，点击右上角「新建器物」添加'
                }
              >
                {!debouncedQuery && statusFilter !== 'retired' && (
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setCreateOpen(true)}
                  >
                    新建首件器物
                  </Button>
                )}
              </Empty>
            ),
          }}
        />
      </Card>

      <CreatePlateDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false)
          if (statusFilter === 'retired') {
            setStatusFilter('all')
          }
        }}
      />

      <EditPlateDrawer
        asset={editingAsset}
        onClose={() => setEditingAsset(null)}
      />

      <PreviewPlateModal
        asset={previewAsset}
        onClose={() => setPreviewAsset(null)}
      />
    </Space>
  )
}
