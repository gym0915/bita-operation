/**
 * [INPUT]: 无外部运行期依赖，对齐后端 /api/admin/v1/plain-plates 与 /api/admin/v1/plating-assets 及 iOS vessels.json 元数据契约。
 * [OUTPUT]: 导出素盘与器物状态/器型/形状/MIME/上传槽位枚举、素盘 DTO 与请求、器物必填素盘引用、元数据/创建/更新与列表 DTO 类型。
 * [POS]: 摆盘管理域（素盘管理与器物管理）前后端契约共享类型定义。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

export const PLATING_UPLOAD_SLOTS = ['plain', 'texture', 'complete'] as const
export type PlatingUploadSlot = (typeof PLATING_UPLOAD_SLOTS)[number]

export const VESSEL_UPLOAD_SLOTS = ['texture', 'complete'] as const
export type VesselUploadSlot = (typeof VESSEL_UPLOAD_SLOTS)[number]

export const PLATING_ASSET_STATUSES = ['published', 'retired'] as const
export type PlatingAssetStatus = (typeof PLATING_ASSET_STATUSES)[number]

export const PLAIN_PLATE_STATUSES = ['active', 'retired'] as const
export type PlainPlateStatus = (typeof PLAIN_PLATE_STATUSES)[number]

export const PLAIN_PLATE_VESSEL_TYPES = ['plate', 'bowl', 'dish', 'tray'] as const
export type PlainPlateVesselType = (typeof PLAIN_PLATE_VESSEL_TYPES)[number]

export const PLAIN_PLATE_SHAPES = [
  'circle',
  'irregular_round',
  'oval',
  'square',
  'rectangle',
] as const
export type PlainPlateShape = (typeof PLAIN_PLATE_SHAPES)[number]

export const PLATING_ASSET_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const
export type PlatingAssetMimeType = (typeof PLATING_ASSET_MIME_TYPES)[number]

export type PresignedUpload = {
  method: 'PUT'
  url: string
  headers: Record<string, string>
  expiresAt: string
}

export type PlatingAssetUploadTarget = {
  objectKey: string
  publicUrl: string
  upload: PresignedUpload
}

export type PlatingAssetUploadUrlRequest = {
  slot: PlatingUploadSlot
  sha256: string
  mimeType: PlatingAssetMimeType
  byteSize: number
  thumbSha256?: string
  thumbMimeType?: PlatingAssetMimeType
  thumbByteSize?: number
}

export type PlatingAssetUploadUrlResponse = PlatingAssetUploadTarget & {
  thumb?: PlatingAssetUploadTarget | null
}

export type PlatingSlotImageInput = {
  objectKey: string
  imageUrl?: string
  sha256: string
  mimeType: PlatingAssetMimeType
  byteSize: number
  width: number
  height: number
}

export type PlatingCompleteImageInput = PlatingSlotImageInput & {
  thumbObjectKey?: string | null
  thumbUrl?: string | null
}

// ============================================================================
// 素盘管理 DTO 与请求契约
// ============================================================================

export type PlainPlateListQuery = {
  status?: PlainPlateStatus
  q?: string
}

export type PlainPlateCreateRequest = {
  code?: string
  name: string
  plainImage: PlatingSlotImageInput
  vesselType: PlainPlateVesselType
  shape: PlainPlateShape
  innerShape?: PlainPlateShape | null
  viewAngle: string
  sortOrder?: number
}

export type PlainPlateUpdateRequest = {
  name?: string
  plainImage?: PlatingSlotImageInput
  vesselType?: PlainPlateVesselType
  shape?: PlainPlateShape
  innerShape?: PlainPlateShape | null
  viewAngle?: string
  sortOrder?: number
  status?: PlainPlateStatus
}

export type PlainPlateDto = {
  id: string
  code: string
  name: string
  status: PlainPlateStatus
  objectKey: string
  imageUrl: string
  sha256: string
  mimeType: PlatingAssetMimeType
  byteSize: number
  width: number
  height: number
  vesselType: PlainPlateVesselType
  shape: PlainPlateShape
  innerShape: PlainPlateShape | null
  viewAngle: string
  sortOrder: number
  vesselCount: number
  createdBy?: string | null
  createdAt: string
  updatedAt: string
  retiredAt: string | null
}

export type PlainPlateListResponse = {
  items: PlainPlateDto[]
}

export type PlainPlateSingleResponse = {
  plainPlate: PlainPlateDto
}

// ============================================================================
// 器物管理 DTO 与请求契约
// ============================================================================

export type PlateThemeColorPair = {
  light: string
  dark: string
}

export type PlateSecondaryColor = {
  name: string
  light: string
  dark: string
}

export type PlateMeta = {
  isPro?: boolean
  vesselType?: string
  shape?: string
  innerShape?: string | null
  material?: string
  viewAngle?: string
  primaryColor?: string
  innerColor?: string | null
  themePrimaryColor?: PlateThemeColorPair
  secondaryColors?: PlateSecondaryColor[]
  style?: string[]
  pattern?: string
  visualComplexity?: string
  patternPlacement?: string
  [key: string]: unknown
}

export type PlatingAssetCreateRequest = {
  code?: string
  name: string
  nameEn?: string | null
  sortOrder?: number
  plainPlateId: string
  textureImage: PlatingSlotImageInput
  completeImage: PlatingCompleteImageInput
  uploadedAt: string
  meta: PlateMeta
}

export type PlatingAssetUpdateRequest = {
  name?: string
  nameEn?: string | null
  sortOrder?: number
  status?: PlatingAssetStatus
  meta?: PlateMeta
  plainPlateId?: string
  textureImage?: PlatingSlotImageInput
  completeImage?: PlatingCompleteImageInput
}

export type PlatingAssetListQuery = {
  status?: PlatingAssetStatus
  q?: string
}

export type PlatingAssetDto = {
  id: string
  code: string
  name: string
  nameEn: string | null
  status: PlatingAssetStatus
  sortOrder: number
  plainPlateId: string
  plainPlateName: string
  imageUrl: string
  thumbUrl: string | null
  plainImageUrl: string
  plainObjectKey: string
  plainSha256: string
  textureImageUrl: string | null
  width: number
  height: number
  byteSize: number
  meta: PlateMeta
  createdAt: string
  uploadedAt: string | null
  publishedAt: string | null
  updatedAt: string
  retiredAt: string | null
}

export type PlatingAssetListResponse = {
  items: PlatingAssetDto[]
}

export type PlatingAssetSingleResponse = {
  asset: PlatingAssetDto
}
