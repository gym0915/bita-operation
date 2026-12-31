/**
 * [INPUT]: 依赖类型定义 @/types/admin、@/types/analytics 与 @/types/plating。
 * [OUTPUT]: 导出上传阈值、素盘与器物槽位配置、iOS vessels.json 属性选项表、状态映射、用户分析与模型统计常量。
 * [POS]: 全局常量单一真相源，消除各页面散落的魔法数字与重复文案。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import type { AdminUserProviderFilter } from '@/types/admin'
import type {
  ModelInvocationRange,
  ModelInvocationStatusFilter,
  ModelJobType,
} from '@/types/analytics'
import type {
  PlainPlateStatus,
  PlateThemeColorPair,
  PlatingAssetMimeType,
  PlatingAssetStatus,
  PlatingUploadSlot,
} from '@/types/plating'

// ============================================================================
// 上传与缩略图约束常量
// ============================================================================

export const MAX_ASSET_FILE_BYTES = 5 * 1024 * 1024
export const THUMBNAIL_MAX_EDGE_PX = 320
export const THUMBNAIL_WEBP_QUALITY = 0.86

export const ALLOWED_ASSET_MIME_TYPES: readonly PlatingAssetMimeType[] = [
  'image/png',
  'image/webp',
  'image/jpeg',
]

export const ALLOWED_ASSET_ACCEPT = '.png,.webp,.jpg,.jpeg,image/png,image/webp,image/jpeg'

// ============================================================================
// 摆盘三图槽位与状态枚举映射
// ============================================================================

export const PLATING_SLOT_CONFIG: ReadonlyArray<{
  slot: PlatingUploadSlot
  title: string
  shortLabel: string
  description: string
  generateThumbnail: boolean
}> = [
  {
    slot: 'plain',
    title: '素盘图（plain）',
    shortLabel: '素盘',
    description: '独立纯色素面器皿底图',
    generateThumbnail: false,
  },
  {
    slot: 'texture',
    title: '纹理图（texture）',
    shortLabel: '纹理',
    description: '独立釉面与纹样材质图',
    generateThumbnail: false,
  },
  {
    slot: 'complete',
    title: '完整盘子图（complete）',
    shortLabel: '完整盘',
    description: '成品展示图，自动生成 WebP 缩略图',
    generateThumbnail: true,
  },
]

export const PLATING_SLOT_CONFIG_MAP: Record<
  PlatingUploadSlot,
  (typeof PLATING_SLOT_CONFIG)[number]
> = {
  plain: PLATING_SLOT_CONFIG[0],
  texture: PLATING_SLOT_CONFIG[1],
  complete: PLATING_SLOT_CONFIG[2],
}

export const PLAIN_PLATE_STATUS_LABEL: Record<PlainPlateStatus, string> = {
  active: '已启用',
  retired: '已停用',
}

export const PLAIN_PLATE_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: PlainPlateStatus | 'all'
  label: string
}> = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '已启用' },
  { value: 'retired', label: '已停用' },
]

export const PLATING_STATUS_LABEL: Record<PlatingAssetStatus, string> = {
  published: '已发布',
  retired: '已下架',
}

export const PLATING_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: PlatingAssetStatus | 'all'
  label: string
}> = [
  { value: 'all', label: '全部' },
  { value: 'published', label: '已发布' },
  { value: 'retired', label: '已下架' },
]

// ============================================================================
// iOS vessels.json 盘子参数选项与中文标签映射
// ============================================================================

export type LabeledOption = {
  value: string
  label: string
}

export const DEFAULT_THEME_PRIMARY_COLOR: PlateThemeColorPair = {
  light: '#FFF1E8',
  dark: '#30221B',
}

export const VESSEL_TYPE_OPTIONS: readonly LabeledOption[] = [
  { value: 'plate', label: '盘（plate）' },
  { value: 'bowl', label: '碗（bowl）' },
  { value: 'dish', label: '碟（dish）' },
  { value: 'tray', label: '托盘（tray）' },
]

export const VESSEL_SHAPE_OPTIONS: readonly LabeledOption[] = [
  { value: 'circle', label: '正圆（circle）' },
  { value: 'irregular_round', label: '不规则圆（irregular_round）' },
  { value: 'oval', label: '椭圆（oval）' },
  { value: 'square', label: '方形（square）' },
  { value: 'rectangle', label: '长方形（rectangle）' },
]

export const PLAIN_PLATE_INNER_SHAPE_OPTIONS: readonly LabeledOption[] = VESSEL_SHAPE_OPTIONS

export const VESSEL_INNER_SHAPE_OPTIONS: readonly LabeledOption[] = [
  ...VESSEL_SHAPE_OPTIONS,
  { value: 'none', label: '无内圈（none）' },
]

export const VESSEL_MATERIAL_OPTIONS: readonly LabeledOption[] = [
  { value: 'ceramic', label: '陶瓷（ceramic）' },
  { value: 'porcelain', label: '瓷（porcelain）' },
  { value: 'wood', label: '木质（wood）' },
  { value: 'glass', label: '玻璃（glass）' },
  { value: 'metal', label: '金属（metal）' },
  { value: 'stone', label: '石材（stone）' },
]

export const VESSEL_VIEW_ANGLE_OPTIONS: readonly LabeledOption[] = [
  { value: 'top', label: '俯视（top）' },
  { value: '45deg', label: '45° 角（45deg）' },
  { value: 'side', label: '侧视（side）' },
]

export const VESSEL_COLOR_SUGGESTIONS: readonly string[] = [
  'white',
  'beige',
  'blue',
  'yellow',
  'pink',
  'green',
  'brown',
  'orange',
  'red',
  'purple',
  'gray',
  'black',
  'multicolor',
]

export const VESSEL_STYLE_OPTIONS: readonly LabeledOption[] = [
  { value: 'artistic', label: '艺术（artistic）' },
  { value: 'modern', label: '现代（modern）' },
  { value: 'rustic', label: '朴质（rustic）' },
  { value: 'vintage', label: '复古（vintage）' },
  { value: 'cute', label: '可爱（cute）' },
  { value: 'traditional', label: '传统（traditional）' },
  { value: 'minimalist', label: '极简（minimalist）' },
]

export const VESSEL_PATTERN_OPTIONS: readonly LabeledOption[] = [
  { value: 'abstract_waves', label: '抽象波纹（abstract_waves）' },
  { value: 'floral', label: '花卉（floral）' },
  { value: 'geometric', label: '几何（geometric）' },
  { value: 'solid', label: '纯色（solid）' },
  { value: 'other', label: '其他（other）' },
]

export const VESSEL_VISUAL_COMPLEXITY_OPTIONS: readonly LabeledOption[] = [
  { value: 'low', label: '低（low）' },
  { value: 'medium', label: '中（medium）' },
  { value: 'high', label: '高（high）' },
]

export const VESSEL_PATTERN_PLACEMENT_OPTIONS: readonly LabeledOption[] = [
  { value: 'full', label: '全盘（full）' },
  { value: 'rim', label: '盘边（rim）' },
  { value: 'center', label: '盘心（center）' },
  { value: 'none', label: '无花纹（none）' },
]

export const VESSEL_TYPE_SHORT_LABEL: Record<string, string> = {
  plate: '盘',
  bowl: '碗',
  dish: '碟',
  tray: '托盘',
}

export const VESSEL_SHAPE_SHORT_LABEL: Record<string, string> = {
  circle: '正圆',
  irregular_round: '不规则圆',
  oval: '椭圆',
  square: '方形',
  rectangle: '长方形',
}

export const VESSEL_VIEW_ANGLE_SHORT_LABEL: Record<string, string> = {
  top: '俯视',
  '45deg': '45° 角',
  side: '侧视',
}

export const VESSEL_MATERIAL_SHORT_LABEL: Record<string, string> = {
  ceramic: '陶瓷',
  porcelain: '瓷',
  wood: '木质',
  glass: '玻璃',
  metal: '金属',
  stone: '石材',
}

export const VESSEL_STYLE_SHORT_LABEL: Record<string, string> = {
  artistic: '艺术',
  modern: '现代',
  rustic: '朴质',
  vintage: '复古',
  cute: '可爱',
  traditional: '传统',
  minimalist: '极简',
}

export const VESSEL_PATTERN_SHORT_LABEL: Record<string, string> = {
  abstract_waves: '抽象波纹',
  floral: '花卉',
  geometric: '几何',
  solid: '纯色',
  other: '其他',
}

export const VESSEL_COMPLEXITY_SHORT_LABEL: Record<string, string> = {
  low: '低复杂度',
  medium: '中复杂度',
  high: '高复杂度',
}

export const VESSEL_PLACEMENT_SHORT_LABEL: Record<string, string> = {
  full: '全盘',
  rim: '盘边',
  center: '盘心',
  none: '无花纹',
}

// ============================================================================
// 用户分析筛选与枚举展示映射
// ============================================================================

export const USER_STATS_DAYS_OPTIONS: ReadonlyArray<{
  value: number
  label: string
}> = [
  { value: 7, label: '近 7 天' },
  { value: 14, label: '近 14 天' },
  { value: 30, label: '近 30 天' },
]

export const USER_PROVIDER_FILTER_OPTIONS: ReadonlyArray<{
  value: AdminUserProviderFilter
  label: string
}> = [
  { value: 'all', label: '全部用户' },
  { value: 'apple', label: '仅 Apple' },
  { value: 'dev_password', label: '仅开发测试号' },
]

export const USER_PROVIDER_LABEL: Record<string, { label: string; color: string }> = {
  apple: { label: 'Apple 登录', color: 'geekblue' },
  dev_password: { label: '开发测试号', color: 'orange' },
}

export const DEFAULT_USERS_PAGE_SIZE = 20

// ============================================================================
// 模型调用统计筛选与类型展示映射（4 核心类型置前）
// ============================================================================

export const MODEL_JOB_TYPE_ORDER: readonly ModelJobType[] = [
  'recipe_generate',
  'recipe_nutrition',
  'meal_image_analysis',
  'meal_edit',
  'recipe_triage',
  'plating_recognition',
]

export const MODEL_JOB_TYPE_META: Record<ModelJobType, { label: string; color: string }> = {
  recipe_generate: { label: '入谱', color: '#2f6f4e' },
  recipe_nutrition: { label: '食谱营养分析', color: '#0284c7' },
  meal_image_analysis: { label: '食记营养分析', color: '#d97706' },
  meal_edit: { label: '食记修改', color: '#7c3aed' },
  recipe_triage: { label: '入谱分诊', color: '#e11d48' },
  plating_recognition: { label: '摆盘识别', color: '#0d9488' },
}

export const MODEL_INVOCATION_RANGE_OPTIONS: ReadonlyArray<{
  value: ModelInvocationRange
  label: string
}> = [
  { value: 'today', label: '今天' },
  { value: 'yesterday', label: '昨天' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
]

export const MODEL_INVOCATION_STATUS_OPTIONS: ReadonlyArray<{
  value: ModelInvocationStatusFilter
  label: string
}> = [
  { value: 'all', label: '全部' },
  { value: 'succeeded', label: '仅成功' },
  { value: 'failed', label: '仅失败' },
]
