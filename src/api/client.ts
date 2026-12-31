/**
 * [INPUT]: 依赖浏览器原生 fetch API。
 * [OUTPUT]: 导出 ApiError、401 全局回调注册、apiRequest（带 Cookie）与 uploadObjectDirect（直传对象存储无 Cookie）。
 * [POS]: 全站唯一 HTTP 请求边界，统一封装错误解析、认证态联动与对象存储直传策略。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

export type ApiErrorPayload = {
  code?: string
  message?: string
  details?: Record<string, unknown>
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: Record<string, unknown>

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type UnauthorizedHandler = () => void
const unauthorizedListeners = new Set<UnauthorizedHandler>()

export function subscribeUnauthorized(handler: UnauthorizedHandler): () => void {
  unauthorizedListeners.add(handler)
  return () => {
    unauthorizedListeners.delete(handler)
  }
}

function notifyUnauthorized(): void {
  unauthorizedListeners.forEach((handler) => handler())
}

// ============================================================================
// 后台 API 统一请求封装（基于 HttpOnly Cookie）
// ============================================================================

type ApiRequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  suppressUnauthorizedEvent?: boolean
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, suppressUnauthorizedEvent = false } = options
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(0, 'NETWORK_ERROR', '网络连接失败，请检查后端服务状态')
  }

  const contentType = response.headers.get('content-type') ?? ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? ((await response.json().catch(() => null)) as unknown) : null

  if (!response.ok) {
    const errBody = (payload && typeof payload === 'object' ? payload : {}) as ApiErrorPayload
    const code = errBody.code ?? `HTTP_${response.status}`
    const message = errBody.message ?? `请求失败（HTTP ${response.status}）`
    if (response.status === 401 && !suppressUnauthorizedEvent) {
      notifyUnauthorized()
    }
    throw new ApiError(response.status, code, message, errBody.details)
  }

  return payload as T
}

export function extractErrorMessage(error: unknown, fallback = '操作失败，请稍后重试'): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

// ============================================================================
// 对象存储预签名直传（禁止携带 Cookie，过滤浏览器禁止手动设置的头）
// ============================================================================

const FORBIDDEN_BROWSER_HEADERS = new Set(['content-length', 'host', 'origin'])

export async function uploadObjectDirect(
  url: string,
  body: Blob,
  signedHeaders: Record<string, string>,
  signal?: AbortSignal,
): Promise<void> {
  const headers: Record<string, string> = {}
  for (const [key, value] of Object.entries(signedHeaders)) {
    if (!FORBIDDEN_BROWSER_HEADERS.has(key.toLowerCase())) {
      headers[key] = value
    }
  }

  let response: Response
  try {
    response = await fetch(url, {
      method: 'PUT',
      credentials: 'omit',
      headers,
      body,
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(0, 'STORAGE_UPLOAD_NETWORK_ERROR', '对象存储直传失败，请检查网络或跨域配置')
  }

  if (!response.ok) {
    throw new ApiError(response.status, 'STORAGE_UPLOAD_FAILED', `对象存储上传失败（HTTP ${response.status}）`)
  }
}
