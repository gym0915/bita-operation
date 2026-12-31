/**
 * [INPUT]: 依赖 @/api/plating、@/lib/constants、@/lib/image-preprocess 与 @/types/plating。
 * [OUTPUT]: 导出器物表单值类型、默认值、器物及其素盘引用的表单映射、vessels.json 一键回填解析器与单槽位上传编排函数。
 * [POS]: 供 CreatePlateDrawer、EditPlateDrawer 与 PlainPlateDrawer 共用的参数序列化及对象存储直传工具。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { requestPlatingUploadUrl, uploadObjectDirect } from '@/api/plating'
import { DEFAULT_THEME_PRIMARY_COLOR } from '@/lib/constants'
import type { PreprocessedPlatingImage } from '@/lib/image-preprocess'
import type {
  PlateMeta,
  PlateSecondaryColor,
  PlatingAssetDto,
  PlatingAssetStatus,
  PlatingCompleteImageInput,
  PlatingSlotImageInput,
  PlatingUploadSlot,
} from '@/types/plating'

export type PlateFormValues = {
  plainPlateId?: string
  name: string
  nameEn?: string
  code?: string
  sortOrder: number
  status?: PlatingAssetStatus
  isPro: boolean
  vesselType: string
  shape: string
  innerShape?: string
  material: string
  viewAngle: string
  primaryColor?: string
  innerColor?: string
  themePrimaryColorLight: string
  themePrimaryColorDark: string
  secondaryColors: PlateSecondaryColor[]
  style: string[]
  pattern?: string
  visualComplexity: string
  patternPlacement: string
}

export const DEFAULT_PLATE_FORM_VALUES: PlateFormValues = {
  plainPlateId: undefined,
  name: '',
  nameEn: '',
  code: '',
  sortOrder: 0,
  status: 'published',
  isPro: false,
  vesselType: 'plate',
  shape: 'circle',
  innerShape: 'circle',
  material: 'ceramic',
  viewAngle: 'top',
  primaryColor: '',
  innerColor: '',
  themePrimaryColorLight: DEFAULT_THEME_PRIMARY_COLOR.light,
  themePrimaryColorDark: DEFAULT_THEME_PRIMARY_COLOR.dark,
  secondaryColors: [],
  style: [],
  pattern: 'solid',
  visualComplexity: 'medium',
  patternPlacement: 'full',
}

const KNOWN_META_KEYS = new Set([
  'isPro',
  'is_pro',
  'vesselType',
  'vessel_type',
  'shape',
  'innerShape',
  'inner_shape',
  'material',
  'viewAngle',
  'view_angle',
  'primaryColor',
  'primary_color',
  'innerColor',
  'inner_color',
  'themePrimaryColor',
  'theme_primary_color',
  'secondaryColors',
  'secondary_colors',
  'style',
  'styles',
  'pattern',
  'visualComplexity',
  'visual_complexity',
  'patternPlacement',
  'pattern_placement',
])

const KNOWN_TOP_LEVEL_KEYS = new Set([
  ...KNOWN_META_KEYS,
  'id',
  'isRetired',
  'code',
  'name',
  'nameZh',
  'name_zh',
  'nameEn',
  'name_en',
  'sortOrder',
  'sort_order',
  'imageName',
  'image_name',
  'imageUrl',
  'image_url',
  'thumbUrl',
  'thumb_url',
  'plainImageUrl',
  'textureImageUrl',
  'meta',
])

// ============================================================================
// Hex 颜色规范化与安全提取
// ============================================================================

export function normalizeHexColor(value: unknown, fallback: string): string {
  if (value && typeof value === 'object' && 'toHexString' in value) {
    const fn = (value as { toHexString?: () => string }).toHexString
    if (typeof fn === 'function') {
      return normalizeHexColor(fn.call(value), fallback)
    }
  }
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`
  if (/^#[0-9a-fA-F]{6}$/.test(withHash) || /^#[0-9a-fA-F]{8}$/.test(withHash)) {
    return withHash.toUpperCase()
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return fallback
}

function readString(obj: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const raw = obj[key]
    if (typeof raw === 'string') {
      const trimmed = raw.trim()
      if (trimmed) return trimmed
    }
  }
  return undefined
}

function readStringArray(obj: Record<string, unknown>, ...keys: string[]): string[] | undefined {
  for (const key of keys) {
    const raw = obj[key]
    if (Array.isArray(raw)) {
      return raw
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw
        .split(/[,，\s]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    }
  }
  return undefined
}

function readThemeColorPair(
  raw: unknown,
  fallback: { light: string; dark: string },
): { light: string; dark: string } | undefined {
  if (typeof raw === 'string' && raw.trim()) {
    return {
      light: normalizeHexColor(raw, fallback.light),
      dark: fallback.dark,
    }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const record = raw as Record<string, unknown>
  const light = normalizeHexColor(record.light, fallback.light)
  const dark = normalizeHexColor(record.dark, fallback.dark)
  return { light, dark }
}

function readSecondaryColors(raw: unknown): PlateSecondaryColor[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const result: PlateSecondaryColor[] = []
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      result.push({
        name: item.trim(),
        light: DEFAULT_THEME_PRIMARY_COLOR.light,
        dark: DEFAULT_THEME_PRIMARY_COLOR.dark,
      })
      continue
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const rec = item as Record<string, unknown>
    const name = readString(rec, 'name', 'color', 'label') ?? ''
    const nested =
      (rec.themeColor as Record<string, unknown> | undefined) ??
      (rec.hex as Record<string, unknown> | undefined) ??
      rec
    const light = normalizeHexColor(nested.light, DEFAULT_THEME_PRIMARY_COLOR.light)
    const dark = normalizeHexColor(nested.dark, DEFAULT_THEME_PRIMARY_COLOR.dark)
    if (name || rec.light || rec.dark) {
      result.push({ name, light, dark })
    }
  }
  return result
}

function extractExtraMeta(source: Record<string, unknown>): Record<string, unknown> {
  const extra: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(source)) {
    if (!KNOWN_TOP_LEVEL_KEYS.has(key) && value !== undefined) {
      extra[key] = value
    }
  }
  return extra
}

// ============================================================================
// DTO <-> 表单 <-> PlateMeta 双向转换
// ============================================================================

export function plateDtoToFormValues(asset: PlatingAssetDto): {
  values: PlateFormValues
  extraMeta: Record<string, unknown>
} {
  const meta = (asset.meta && typeof asset.meta === 'object' ? asset.meta : {}) as Record<
    string,
    unknown
  >
  const themePair = readThemeColorPair(
    meta.themePrimaryColor ?? meta.theme_primary_color,
    DEFAULT_THEME_PRIMARY_COLOR,
  )
  const secondaryColors = readSecondaryColors(meta.secondaryColors ?? meta.secondary_colors) ?? []

  return {
    values: {
      plainPlateId: asset.plainPlateId,
      name: asset.name,
      nameEn: asset.nameEn ?? '',
      code: asset.code,
      sortOrder: asset.sortOrder,
      status: asset.status,
      isPro: meta.isPro === true || meta.is_pro === true,
      vesselType: readString(meta, 'vesselType', 'vessel_type') ?? 'plate',
      shape: readString(meta, 'shape') ?? 'circle',
      innerShape: readString(meta, 'innerShape', 'inner_shape') ?? undefined,
      material: readString(meta, 'material') ?? 'ceramic',
      viewAngle: readString(meta, 'viewAngle', 'view_angle') ?? 'top',
      primaryColor: readString(meta, 'primaryColor', 'primary_color') ?? '',
      innerColor: readString(meta, 'innerColor', 'inner_color') ?? '',
      themePrimaryColorLight: themePair?.light ?? DEFAULT_THEME_PRIMARY_COLOR.light,
      themePrimaryColorDark: themePair?.dark ?? DEFAULT_THEME_PRIMARY_COLOR.dark,
      secondaryColors,
      style: readStringArray(meta, 'style', 'styles') ?? [],
      pattern: readString(meta, 'pattern') ?? '',
      visualComplexity: readString(meta, 'visualComplexity', 'visual_complexity') ?? 'medium',
      patternPlacement: readString(meta, 'patternPlacement', 'pattern_placement') ?? 'full',
    },
    extraMeta: extractExtraMeta(meta),
  }
}

export function formValuesToPlateMeta(
  values: PlateFormValues,
  extraMeta: Record<string, unknown> = {},
): PlateMeta {
  const light = normalizeHexColor(values.themePrimaryColorLight, DEFAULT_THEME_PRIMARY_COLOR.light)
  const dark = normalizeHexColor(values.themePrimaryColorDark, DEFAULT_THEME_PRIMARY_COLOR.dark)

  const secondaryColors = (values.secondaryColors ?? [])
    .map((item) => ({
      name: (item?.name ?? '').trim(),
      light: normalizeHexColor(item?.light, DEFAULT_THEME_PRIMARY_COLOR.light),
      dark: normalizeHexColor(item?.dark, DEFAULT_THEME_PRIMARY_COLOR.dark),
    }))
    .filter((item) => item.name.length > 0)

  const style = (values.style ?? []).map((item) => item.trim()).filter(Boolean)

  const meta: PlateMeta = {
    ...extraMeta,
    isPro: values.isPro === true,
    vesselType: values.vesselType?.trim() || 'plate',
    shape: values.shape?.trim() || 'circle',
    innerShape: values.innerShape?.trim() || null,
    material: values.material?.trim() || 'ceramic',
    viewAngle: values.viewAngle?.trim() || 'top',
    primaryColor: values.primaryColor?.trim() || '',
    innerColor: values.innerColor?.trim() || null,
    themePrimaryColor: { light, dark },
    secondaryColors,
    style,
    pattern: values.pattern?.trim() || 'solid',
    visualComplexity: values.visualComplexity?.trim() || 'medium',
    patternPlacement: values.patternPlacement?.trim() || 'full',
  }

  return meta
}

// ============================================================================
// vessels.json 粘贴解析与一键回填
// ============================================================================

export function parseVesselsJsonToFormPatch(raw: string): {
  patch: Partial<PlateFormValues>
  extraMeta: Record<string, unknown>
  filledFieldCount: number
} {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new Error('请先粘贴 vessels.json 中的单个盘子 JSON 对象')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    throw new Error('JSON 解析失败，请检查括号、引号或逗号格式')
  }

  // 兼容直接粘贴单元素数组或 { vessels: [ ... ] }
  let rootObj: Record<string, unknown>
  if (Array.isArray(parsed)) {
    if (parsed.length !== 1 || !parsed[0] || typeof parsed[0] !== 'object') {
      throw new Error('请粘贴单个盘子的 JSON 对象（数组仅支持包含 1 项）')
    }
    rootObj = parsed[0] as Record<string, unknown>
  } else if (parsed && typeof parsed === 'object') {
    const rec = parsed as Record<string, unknown>
    if (Array.isArray(rec.vessels)) {
      if (rec.vessels.length !== 1 || !rec.vessels[0] || typeof rec.vessels[0] !== 'object') {
        throw new Error('检测到 vessels 数组，请只保留单个盘子对象再回填')
      }
      rootObj = rec.vessels[0] as Record<string, unknown>
    } else {
      rootObj = rec
    }
  } else {
    throw new Error('请输入合法的 JSON 对象')
  }

  // 兼容顶层平铺字段与嵌套 meta 字段
  const nestedMeta =
    rootObj.meta && typeof rootObj.meta === 'object' && !Array.isArray(rootObj.meta)
      ? (rootObj.meta as Record<string, unknown>)
      : {}
  const merged: Record<string, unknown> = { ...rootObj, ...nestedMeta }

  const patch: Partial<PlateFormValues> = {}

  const name = readString(rootObj, 'name', 'nameZh', 'name_zh')
  if (name) patch.name = name

  const nameEn = readString(rootObj, 'nameEn', 'name_en')
  if (nameEn) patch.nameEn = nameEn

  const code = readString(rootObj, 'code', 'id')
  if (code) patch.code = code

  const sortOrderRaw = rootObj.sortOrder ?? rootObj.sort_order
  if (typeof sortOrderRaw === 'number' && Number.isFinite(sortOrderRaw)) {
    patch.sortOrder = Math.trunc(sortOrderRaw)
  }

  const isProRaw = merged.isPro ?? merged.is_pro
  if (typeof isProRaw === 'boolean') {
    patch.isPro = isProRaw
  }

  const vesselType = readString(merged, 'vesselType', 'vessel_type')
  if (vesselType) patch.vesselType = vesselType

  const shape = readString(merged, 'shape')
  if (shape) patch.shape = shape

  if ('innerShape' in merged || 'inner_shape' in merged) {
    patch.innerShape = readString(merged, 'innerShape', 'inner_shape') ?? undefined
  }

  const material = readString(merged, 'material')
  if (material) patch.material = material

  const viewAngle = readString(merged, 'viewAngle', 'view_angle')
  if (viewAngle) patch.viewAngle = viewAngle

  const primaryColor = readString(merged, 'primaryColor', 'primary_color')
  if (primaryColor) patch.primaryColor = primaryColor

  if ('innerColor' in merged || 'inner_color' in merged) {
    patch.innerColor = readString(merged, 'innerColor', 'inner_color') ?? ''
  }

  const themePair = readThemeColorPair(
    merged.themePrimaryColor ?? merged.theme_primary_color,
    DEFAULT_THEME_PRIMARY_COLOR,
  )
  if (themePair) {
    patch.themePrimaryColorLight = themePair.light
    patch.themePrimaryColorDark = themePair.dark
  }

  const secondaryColors = readSecondaryColors(merged.secondaryColors ?? merged.secondary_colors)
  if (secondaryColors) patch.secondaryColors = secondaryColors

  const style = readStringArray(merged, 'style', 'styles')
  if (style) patch.style = style

  const pattern = readString(merged, 'pattern')
  if (pattern) patch.pattern = pattern

  const visualComplexity = readString(merged, 'visualComplexity', 'visual_complexity')
  if (visualComplexity) patch.visualComplexity = visualComplexity

  const patternPlacement = readString(merged, 'patternPlacement', 'pattern_placement')
  if (patternPlacement) patch.patternPlacement = patternPlacement

  const filledFieldCount = Object.keys(patch).length
  if (filledFieldCount === 0) {
    throw new Error('未识别到有效的盘子参数字段，请检查 JSON 内容')
  }

  return {
    patch,
    extraMeta: extractExtraMeta(merged),
    filledFieldCount,
  }
}

// ============================================================================
// 单槽位预签名申请 + 对象存储直传
// ============================================================================

export async function uploadPreparedSlotImage(
  slot: 'plain' | 'texture',
  prepared: PreprocessedPlatingImage,
): Promise<PlatingSlotImageInput>
export async function uploadPreparedSlotImage(
  slot: 'complete',
  prepared: PreprocessedPlatingImage,
): Promise<PlatingCompleteImageInput>
export async function uploadPreparedSlotImage(
  slot: PlatingUploadSlot,
  prepared: PreprocessedPlatingImage,
): Promise<PlatingSlotImageInput | PlatingCompleteImageInput> {
  const presigned = await requestPlatingUploadUrl({
    slot,
    sha256: prepared.sha256,
    mimeType: prepared.mimeType,
    byteSize: prepared.byteSize,
    ...(slot === 'complete' && prepared.thumb
      ? {
          thumbSha256: prepared.thumb.sha256,
          thumbMimeType: prepared.thumb.mimeType,
          thumbByteSize: prepared.thumb.byteSize,
        }
      : {}),
  })

  const uploads: Promise<void>[] = [
    uploadObjectDirect(presigned.upload.url, prepared.file, presigned.upload.headers),
  ]

  if (slot === 'complete' && presigned.thumb && prepared.thumb) {
    uploads.push(
      uploadObjectDirect(
        presigned.thumb.upload.url,
        prepared.thumb.blob,
        presigned.thumb.upload.headers,
      ),
    )
  }

  await Promise.all(uploads)

  const baseInput: PlatingSlotImageInput = {
    objectKey: presigned.objectKey,
    imageUrl: presigned.publicUrl,
    sha256: prepared.sha256,
    mimeType: prepared.mimeType,
    byteSize: prepared.byteSize,
    width: prepared.width,
    height: prepared.height,
  }

  if (slot === 'complete') {
    return {
      ...baseInput,
      thumbObjectKey: presigned.thumb?.objectKey ?? null,
      thumbUrl: presigned.thumb?.publicUrl ?? null,
    }
  }

  return baseInput
}
