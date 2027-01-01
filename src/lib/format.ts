/**
 * [INPUT]: 无外部运行期依赖。
 * [OUTPUT]: 导出文件体积、百分比与人民币金额（含空值占位）、日期时间、北京时间输入转换与上海自然月偏移纯函数。
 * [POS]: 供摆盘管理、用户分析、模型统计与营销管理页面复用的纯格式化工具模块。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '-'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function formatPercent(rate: number): string {
  if (!Number.isFinite(rate)) return '0.0%'
  return `${(rate * 100).toFixed(1)}%`
}

export function formatOptionalPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) {
    return '—'
  }
  return `${(rate * 100).toFixed(1)}%`
}

export function formatOptionalCny(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `¥${value.toLocaleString('zh-CN', {
    minimumFractionDigits: value > 0 && value < 0.01 ? 4 : 2,
    maximumFractionDigits: 4,
  })}`
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-')
  if (parts.length === 3) {
    return `${parts[1]}-${parts[2]}`
  }
  return dateStr
}

// ============================================================================
// 北京时间（Asia/Shanghai，固定 UTC+8）日期与自然月工具
// ============================================================================

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000

export function formatBeijingDateTime(iso: string | null | undefined): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function isoToShanghaiLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return ''
  return new Date(ms + SHANGHAI_OFFSET_MS).toISOString().slice(0, 16)
}

export function shanghaiLocalInputToIso(localValue: string | null | undefined): string | null {
  const trimmed = localValue?.trim()
  if (!trimmed) return null
  const normalized = trimmed.length === 16 ? `${trimmed}:00` : trimmed
  const date = new Date(`${normalized}+08:00`)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function getCurrentShanghaiPeriodKey(now = new Date()): string {
  return new Date(now.getTime() + SHANGHAI_OFFSET_MS).toISOString().slice(0, 7)
}

export function shiftPeriodKey(periodKey: string, deltaMonths: number): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(periodKey)
  if (!match) return periodKey
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1 + deltaMonths
  const targetYear = year + Math.floor(monthIndex / 12)
  const targetMonth = ((monthIndex % 12) + 12) % 12 + 1
  return `${String(targetYear).padStart(4, '0')}-${String(targetMonth).padStart(2, '0')}`
}

export function listPeriodKeysDesc(startPeriodKey: string, endPeriodKey: string): string[] {
  const result: string[] = []
  let cursor = endPeriodKey
  for (let i = 0; i < 60; i += 1) {
    result.push(cursor)
    if (cursor <= startPeriodKey) break
    cursor = shiftPeriodKey(cursor, -1)
  }
  return result
}
