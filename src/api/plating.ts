/**
 * [INPUT]: 依赖 @/api/client 与 @/types/plating。
 * [OUTPUT]: 导出素盘 CRUD、器物列表查询、槽位预签名申请、对象存储直传、器物创建与更新接口函数及 Query Keys。
 * [POS]: /api/admin/v1/plain-plates 与 /api/admin/v1/plating-assets 业务接口封装层。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { apiRequest, uploadObjectDirect } from '@/api/client'
import type {
  PlainPlateCreateRequest,
  PlainPlateDto,
  PlainPlateListQuery,
  PlainPlateListResponse,
  PlainPlateSingleResponse,
  PlainPlateUpdateRequest,
  PlatingAssetCreateRequest,
  PlatingAssetDto,
  PlatingAssetListQuery,
  PlatingAssetListResponse,
  PlatingAssetSingleResponse,
  PlatingAssetUpdateRequest,
  PlatingAssetUploadUrlRequest,
  PlatingAssetUploadUrlResponse,
} from '@/types/plating'

// ============================================================================
// 素盘管理接口（/api/admin/v1/plain-plates）
// ============================================================================

export const plainPlatesQueryKeys = {
  all: ['admin', 'plain-plates'] as const,
  list: (query: PlainPlateListQuery) => ['admin', 'plain-plates', 'list', query] as const,
}

export async function listPlainPlates(
  query: PlainPlateListQuery,
  signal?: AbortSignal,
): Promise<PlainPlateDto[]> {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  const keyword = query.q?.trim()
  if (keyword) params.set('q', keyword)
  const search = params.toString()
  const path = search ? `/api/admin/v1/plain-plates?${search}` : '/api/admin/v1/plain-plates'
  const data = await apiRequest<PlainPlateListResponse>(path, { signal })
  return data.items
}

export async function createPlainPlate(input: PlainPlateCreateRequest): Promise<PlainPlateDto> {
  const data = await apiRequest<PlainPlateSingleResponse>('/api/admin/v1/plain-plates', {
    method: 'POST',
    body: input,
  })
  return data.plainPlate
}

export async function updatePlainPlate(
  id: string,
  input: PlainPlateUpdateRequest,
): Promise<PlainPlateDto> {
  const data = await apiRequest<PlainPlateSingleResponse>(`/api/admin/v1/plain-plates/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return data.plainPlate
}

// ============================================================================
// 器物管理与通用槽位上传接口（/api/admin/v1/plating-assets）
// ============================================================================

export const platingAssetsQueryKeys = {
  all: ['admin', 'plating-assets'] as const,
  list: (query: PlatingAssetListQuery) => ['admin', 'plating-assets', 'list', query] as const,
}

export async function listPlatingAssets(
  query: PlatingAssetListQuery,
  signal?: AbortSignal,
): Promise<PlatingAssetDto[]> {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  const keyword = query.q?.trim()
  if (keyword) params.set('q', keyword)
  const search = params.toString()
  const path = search ? `/api/admin/v1/plating-assets?${search}` : '/api/admin/v1/plating-assets'
  const data = await apiRequest<PlatingAssetListResponse>(path, { signal })
  return data.items
}

export async function requestPlatingUploadUrl(
  input: PlatingAssetUploadUrlRequest,
): Promise<PlatingAssetUploadUrlResponse> {
  return apiRequest<PlatingAssetUploadUrlResponse>('/api/admin/v1/plating-assets/upload-url', {
    method: 'POST',
    body: input,
  })
}

export async function createPlatingAsset(input: PlatingAssetCreateRequest): Promise<PlatingAssetDto> {
  const data = await apiRequest<PlatingAssetSingleResponse>('/api/admin/v1/plating-assets', {
    method: 'POST',
    body: input,
  })
  return data.asset
}

export async function updatePlatingAsset(
  id: string,
  input: PlatingAssetUpdateRequest,
): Promise<PlatingAssetDto> {
  const data = await apiRequest<PlatingAssetSingleResponse>(`/api/admin/v1/plating-assets/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return data.asset
}

export { uploadObjectDirect }
