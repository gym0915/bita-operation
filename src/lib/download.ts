/**
 * [INPUT]: 依赖浏览器 Fetch、Blob、URL 与 DOM。
 * [OUTPUT]: 导出 downloadRemoteFile，下载原图，失败时尝试打开原图并抛出提示。
 * [POS]: 为摆盘管理提供文件命名与浏览器下载能力。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

function imageFilename(filename: string, path: string, type: string) {
  const extension = /\.(png|webp|jpe?g)$/i
  const format = type.match(/^image\/(png|webp|jpe?g)$/i)?.[1]
    ?? path.match(extension)?.[1] ?? filename.match(extension)?.[1] ?? 'png'
  const stem = filename.replace(extension, '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim()
  return `${stem || 'image'}.${format.toLowerCase().replace('jpeg', 'jpg')}`
}

export async function downloadRemoteFile(url: string, filename: string): Promise<void> {
  const source = new URL(url, window.location.href)
  if (!['http:', 'https:'].includes(source.protocol)) throw new Error('原图地址无效')
  try {
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' })
    if (!response.ok) throw new Error(response.statusText)
    const blob = await response.blob()
    if (!blob.size || blob.type.startsWith('text/')) throw new Error('原图内容无效')
    const link = document.createElement('a')
    link.download = imageFilename(filename, source.pathname, blob.type)
    const objectUrl = URL.createObjectURL(blob)
    try {
      link.href = objectUrl
      document.body.appendChild(link)
      link.click()
    } finally {
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    }
  } catch {
    window.open(source.href, '_blank', 'noopener,noreferrer')
    throw new Error('直接下载失败。请在新窗口另存原图。若窗口未打开，请点击下方链接。')
  }
}
