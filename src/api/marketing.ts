/**
 * [INPUT]: 依赖 @/api/client 与 @/types/marketing。
 * [OUTPUT]: 导出发券对象核对、手动发券、营销活动 CRUD、活动使用明细查询、月度重置规则查询与下月排期设置/撤销接口及 TanStack Query Keys。
 * [POS]: /api/admin/v1/marketing/* 业务接口封装层。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { apiRequest } from '@/api/client'
import type {
  CampaignVouchersQuery,
  CampaignVouchersResponseDto,
  EntitlementVouchersQuery,
  MarketingCampaignCreateRequest,
  MarketingCampaignDto,
  MarketingCampaignListQuery,
  MarketingCampaignListResponseDto,
  MarketingCampaignSingleResponseDto,
  MarketingCampaignUpdateRequest,
  MonthlyQuotaTier,
  MonthlyRulesResponseDto,
  ScheduleMonthlyRuleRequest,
} from '@/types/marketing'

// ============================================================================
// TanStack Query Keys
// ============================================================================

export const marketingQueryKeys = {
  all: ['admin', 'marketing'] as const,
  campaignsAll: ['admin', 'marketing', 'campaigns'] as const,
  campaignsList: (query: MarketingCampaignListQuery) => ['admin', 'marketing', 'campaigns', 'list', query] as const,
  campaignVouchersAll: (campaignId: string) => ['admin', 'marketing', 'campaigns', campaignId, 'vouchers'] as const,
  campaignVouchers: (query: CampaignVouchersQuery) =>
    ['admin', 'marketing', 'campaigns', query.campaignId, 'vouchers', query] as const,
  entitlementVouchers: (query: EntitlementVouchersQuery) =>
    ['admin', 'marketing', 'entitlements', query.sourceKind, 'vouchers', query] as const,
  monthlyRulesAll: ['admin', 'marketing', 'monthly-rules'] as const,
  monthlyRules: (periodKey?: string) => ['admin', 'marketing', 'monthly-rules', periodKey ?? 'current'] as const,
}

// ============================================================================
// 营销活动券接口（/api/admin/v1/marketing/campaigns）
// ============================================================================

export async function listMarketingCampaigns(
  query: MarketingCampaignListQuery,
  signal?: AbortSignal,
): Promise<MarketingCampaignDto[]> {
  const params = new URLSearchParams()
  if (query.status) params.set('status', query.status)
  const keyword = query.q?.trim()
  if (keyword) params.set('q', keyword)
  const search = params.toString()
  const path = search ? `/api/admin/v1/marketing/campaigns?${search}` : '/api/admin/v1/marketing/campaigns'
  const data = await apiRequest<MarketingCampaignListResponseDto>(path, { signal })
  return data.items
}

export async function createMarketingCampaign(input: MarketingCampaignCreateRequest): Promise<MarketingCampaignDto> {
  const data = await apiRequest<MarketingCampaignSingleResponseDto>('/api/admin/v1/marketing/campaigns', {
    method: 'POST',
    body: input,
  })
  return data.campaign
}

export async function updateMarketingCampaign(
  id: string,
  input: MarketingCampaignUpdateRequest,
): Promise<MarketingCampaignDto> {
  const data = await apiRequest<MarketingCampaignSingleResponseDto>(`/api/admin/v1/marketing/campaigns/${id}`, {
    method: 'PATCH',
    body: input,
  })
  return data.campaign
}

export async function fetchCampaignVouchers(
  query: CampaignVouchersQuery,
  signal?: AbortSignal,
): Promise<CampaignVouchersResponseDto> {
  const params = new URLSearchParams({
    page: String(query.page),
    pageSize: String(query.pageSize),
  })
  if (query.status) params.set('status', query.status)
  const keyword = query.q?.trim()
  if (keyword) params.set('q', keyword)
  return apiRequest<CampaignVouchersResponseDto>(
    `/api/admin/v1/marketing/campaigns/${query.campaignId}/vouchers?${params.toString()}`,
    { signal },
  )
}

export async function fetchEntitlementVouchers(
  query: EntitlementVouchersQuery,
  signal?: AbortSignal,
): Promise<CampaignVouchersResponseDto> {
  const params = new URLSearchParams({
    sourceKind: query.sourceKind,
    page: String(query.page),
    pageSize: String(query.pageSize),
  })
  if (query.periodKey) params.set('periodKey', query.periodKey)
  if (query.status) params.set('status', query.status)
  const keyword = query.q?.trim()
  if (keyword) params.set('q', keyword)
  return apiRequest<CampaignVouchersResponseDto>(
    `/api/admin/v1/marketing/entitlements/vouchers?${params.toString()}`,
    { signal },
  )
}

// ============================================================================
// 月度重置规则接口（/api/admin/v1/marketing/monthly-rules）
// ============================================================================

export async function fetchMonthlyRules(periodKey?: string, signal?: AbortSignal): Promise<MonthlyRulesResponseDto> {
  const params = new URLSearchParams()
  if (periodKey) params.set('periodKey', periodKey)
  const search = params.toString()
  const path = search ? `/api/admin/v1/marketing/monthly-rules?${search}` : '/api/admin/v1/marketing/monthly-rules'
  return apiRequest<MonthlyRulesResponseDto>(path, { signal })
}

export async function scheduleMonthlyRule(tier: MonthlyQuotaTier, input: ScheduleMonthlyRuleRequest): Promise<unknown> {
  return apiRequest<unknown>(`/api/admin/v1/marketing/monthly-rules/${tier}/schedule`, {
    method: 'PUT',
    body: input,
  })
}

export async function cancelScheduledMonthlyRule(tier: MonthlyQuotaTier): Promise<unknown> {
  return apiRequest<unknown>(`/api/admin/v1/marketing/monthly-rules/${tier}/schedule`, {
    method: 'DELETE',
  })
}

export function fetchGrantRecipient(shortId: string, signal?: AbortSignal) {
  return apiRequest<{ recipient: { displayName: string; tier: string } | null }>(
    `/api/admin/v1/marketing/recipient/${shortId}`,
    { signal },
  )
}

export function grantCampaignVoucher(input: {
  campaignId: string
  shortId: string
  requestId: string
  reason: string
}) {
  const { campaignId, ...body } = input
  return apiRequest<{ voucherId: string }>(`/api/admin/v1/marketing/campaigns/${campaignId}/grants`, {
    method: 'POST',
    body,
  })
}
