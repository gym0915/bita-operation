/**
 * [INPUT]: 依赖浏览器 SubtleCrypto、Canvas 2D 与 @/lib/constants 上传限制常量。
 * [OUTPUT]: 导出 preprocessPlatingImageFile 与 PreprocessedPlatingImage 类型。
 * [POS]: 摆盘素材上传前的浏览器端预处理核心，计算原图尺寸与 SHA-256 并按需生成 320px WebP 缩略图。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import {
  ALLOWED_ASSET_MIME_TYPES,
  MAX_ASSET_FILE_BYTES,
  THUMBNAIL_MAX_EDGE_PX,
  THUMBNAIL_WEBP_QUALITY,
} from '@/lib/constants'
import type { PlatingAssetMimeType } from '@/types/plating'

export type PreprocessedThumbnail = {
  blob: Blob
  mimeType: PlatingAssetMimeType
  byteSize: number
  width: number
  height: number
  sha256: string
}

export type PreprocessedPlatingImage = {
  file: File
  mimeType: PlatingAssetMimeType
  byteSize: number
  width: number
  height: number
  sha256: string
  thumb: PreprocessedThumbnail | null
}

// ============================================================================
// SHA-256 哈希与 MIME 校验
// ============================================================================

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (!window.crypto?.subtle) {
    throw new Error('当前浏览器环境不支持 SubtleCrypto，请使用 HTTPS 或 localhost 访问')
  }
  const digest = await window.crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function normalizeMimeType(file: File): PlatingAssetMimeType {
  if (ALLOWED_ASSET_MIME_TYPES.includes(file.type as PlatingAssetMimeType)) {
    return file.type as PlatingAssetMimeType
  }
  const lower = file.name.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  throw new Error('仅支持 PNG、WebP、JPG 格式图片')
}

// ============================================================================
// 图片解码与 Canvas 缩略图生成
// ============================================================================

function loadHtmlImage(file: File): Promise<{ image: HTMLImageElement; cleanup: () => void }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ image: img, cleanup: () => URL.revokeObjectURL(objectUrl) })
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('图片解析失败，请确认文件未损坏'))
    }
    img.src = objectUrl
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('缩略图编码失败'))
          return
        }
        resolve(blob)
      },
      mimeType,
      quality,
    )
  })
}

async function renderThumbnail(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
): Promise<{
  blob: Blob
  mimeType: PlatingAssetMimeType
  width: number
  height: number
}> {
  const maxDim = Math.max(srcWidth, srcHeight)
  const scale = maxDim > THUMBNAIL_MAX_EDGE_PX ? THUMBNAIL_MAX_EDGE_PX / maxDim : 1
  const width = Math.max(1, Math.round(srcWidth * scale))
  const height = Math.max(1, Math.round(srcHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('浏览器不支持 Canvas 2D 上下文')
  }

  ctx.clearRect(0, 0, width, height)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, width, height)

  const blob = await canvasToBlob(canvas, 'image/webp', THUMBNAIL_WEBP_QUALITY)
  const resolvedMime: PlatingAssetMimeType = ALLOWED_ASSET_MIME_TYPES.includes(
    blob.type as PlatingAssetMimeType,
  )
    ? (blob.type as PlatingAssetMimeType)
    : 'image/webp'

  return { blob, mimeType: resolvedMime, width, height }
}

export async function preprocessPlatingImageFile(
  file: File,
  options: { generateThumbnail?: boolean } = {},
): Promise<PreprocessedPlatingImage> {
  const { generateThumbnail = true } = options
  const mimeType = normalizeMimeType(file)
  if (file.size <= 0) {
    throw new Error('图片文件为空')
  }
  if (file.size > MAX_ASSET_FILE_BYTES) {
    throw new Error('图片大小不能超过 5MB')
  }

  const originalBuffer = await file.arrayBuffer()
  const sha256 = await sha256Hex(originalBuffer)

  let width = 0
  let height = 0
  let thumbResult: {
    blob: Blob
    mimeType: PlatingAssetMimeType
    width: number
    height: number
  } | null = null

  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file)
    try {
      width = bitmap.width
      height = bitmap.height
      if (generateThumbnail) {
        thumbResult = await renderThumbnail(bitmap, width, height)
      }
    } finally {
      bitmap.close()
    }
  } else {
    const { image, cleanup } = await loadHtmlImage(file)
    try {
      width = image.naturalWidth
      height = image.naturalHeight
      if (generateThumbnail) {
        thumbResult = await renderThumbnail(image, width, height)
      }
    } finally {
      cleanup()
    }
  }

  if (width <= 0 || height <= 0) {
    throw new Error('无法识别图片尺寸')
  }

  let thumb: PreprocessedThumbnail | null = null
  if (thumbResult) {
    const thumbBuffer = await thumbResult.blob.arrayBuffer()
    const thumbSha256 = await sha256Hex(thumbBuffer)
    thumb = {
      blob: thumbResult.blob,
      mimeType: thumbResult.mimeType,
      byteSize: thumbResult.blob.size,
      width: thumbResult.width,
      height: thumbResult.height,
      sha256: thumbSha256,
    }
  }

  return {
    file,
    mimeType,
    byteSize: file.size,
    width,
    height,
    sha256,
    thumb,
  }
}
