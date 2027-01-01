/**
 * [INPUT]: 无外部运行期依赖，对齐 Story 11.4 营销活动券与月度重置规则后端 DTO 契约。
 * [OUTPUT]: 导出营销活动、持券明细、月度重置规则与统计的所有枚举、请求体及响应 DTO 类型。
 * [POS]: 运营后台营销管理域共享类型定义单一真相源。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */

// ============================================================================
// 营销活动券枚举与 DTO
// ============================================================================

export const MARKETING_CAMPAIGN_STATUSES = ['draft', 'published', 'paused', 'ended'] as const
export type MarketingCampaignStatus = (typeof MARKETING_CAMPAIGN_STATUSES)[number]

export const MARKETING_AUDIENCE_TYPES = ['new_user', 'all', 'returning', 'specific_users'] as const
export type MarketingAudienceType = (typeof MARKETING_AUDIENCE_TYPES)[number]

export const MARKETING_TRIGGER_EVENTS = [
  'user_registered',
  'user_login',
  'trial_started',
  'first_paid',
  'paid_renewal',
  'first_meal_logged',
  'first_recipe_created',
  'manual_claim',
  'admin_grant',
] as const
export type MarketingTriggerEvent = (typeof MARKETING_TRIGGER_EVENTS)[number]

export const MARKETING_ACTIVATION_MODES = ['auto_on_grant', 'auto_on_first_use', 'manual_claim'] as const
export type MarketingActivationMode = (typeof MARKETING_ACTIVATION_MODES)[number]

export const MARKETING_REWARD_TYPES = ['ai_quota_pack', 'plate_unlock', 'pro_trial'] as const
export type MarketingRewardType = (typeof MARKETING_REWARD_TYPES)[number]

export const MARKETING_ANTI_ABUSE_SCOPES = ['identity_fingerprint', 'user'] as const
export type MarketingAntiAbuseScope = (typeof MARKETING_ANTI_ABUSE_SCOPES)[number]

export const VOUCHER_EFFECTIVE_STATUSES = ['pending_activation', 'active', 'exhausted', 'expired', 'revoked'] as const
export type VoucherEffectiveStatus = (typeof VOUCHER_EFFECTIVE_STATUSES)[number]

export type MarketingRewardPayloadDto = {
  units: number
}

export type MarketingCampaignMetricsDto = {
  grantedUsers: number
  activatedUsers: number
  remainingUnits: number
  totalGrantedUnits: number
  totalUsedUnits: number
  totalReleasedUnits: number
  exhaustedUsers: number
  expiredUsers: number
}

export type MarketingCampaignDto = MarketingCampaignMetricsDto & {
  id: string
  code: string
  name: string
  description: string | null
  status: MarketingCampaignStatus
  targetTiers: string[]
  proPlans: string[]
  targetShortIds: string[]
  maxRecipients: number
  maxUnits: number
  audienceType: MarketingAudienceType
  triggerEvent: MarketingTriggerEvent
  activationMode: MarketingActivationMode
  campaignStartsAt: string | null
  campaignEndsAt: string | null
  rewardType: MarketingRewardType
  rewardPayload: MarketingRewardPayloadDto
  rewardValidityDays: number | null
  perUserLimit: number
  antiAbuseScope: MarketingAntiAbuseScope
  createdBy: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export type MarketingCampaignListQuery = {
  status?: MarketingCampaignStatus
  q?: string
}

export type MarketingCampaignListResponseDto = {
  items: MarketingCampaignDto[]
}

export type MarketingCampaignSingleResponseDto = { campaign: MarketingCampaignDto }

export type MarketingCampaignCreateRequest = {
  name: string
  code?: string
  description?: string | null
  status: 'draft' | 'published'
  targetTiers: string[]
  proPlans: string[]
  targetShortIds: string[]
  maxRecipients: number
  maxUnits: number
  audienceType: MarketingAudienceType
  triggerEvent: MarketingTriggerEvent
  activationMode: MarketingActivationMode
  campaignStartsAt?: string | null
  campaignEndsAt?: string | null
  rewardType: MarketingRewardType
  rewardPayload: MarketingRewardPayloadDto
  rewardValidityDays: number | null
  perUserLimit?: number
  antiAbuseScope: MarketingAntiAbuseScope
}

export type MarketingCampaignUpdateRequest = {
  name?: string
  code?: string
  description?: string | null
  status?: MarketingCampaignStatus
  targetTiers?: string[]
  proPlans?: string[]
  targetShortIds?: string[]
  maxRecipients?: number
  maxUnits?: number
  perUserLimit?: number
  audienceType?: MarketingAudienceType
  triggerEvent?: MarketingTriggerEvent
  activationMode?: MarketingActivationMode
  campaignStartsAt?: string | null
  campaignEndsAt?: string | null
  rewardType?: MarketingRewardType
  rewardPayload?: MarketingRewardPayloadDto
  rewardValidityDays?: number | null
  antiAbuseScope?: MarketingAntiAbuseScope
}

export type CampaignVoucherSummaryDto = {
  grantedUsers: number
  activatedUsers: number
  activationRate: number
  totalGrantedUnits: number
  totalSettledUnits: number
  totalReleasedUnits: number
  redemptionRate: number
  exhaustedUsers: number
  expiredUsers: number
  deletedUsersCount: number
}

export type CampaignVoucherItemDto = {
  id: string
  userId?: string
  userShortId: string
  displayName: string
  status: VoucherEffectiveStatus
  totalUnits: number
  usedUnits: number
  reservedUnits: number
  succeededCount: number
  failedCount: number
  grantedAt: string
  activatedAt: string | null
  expiresAt: string | null
}

export type CampaignVouchersQuery = {
  campaignId: string
  page: number
  pageSize: number
  status?: VoucherEffectiveStatus
  q?: string
}

export type EntitlementVoucherSourceKind = 'monthly_reset' | 'pro_trial' | 'pro_subscription_cycle'

export type EntitlementVouchersQuery = {
  sourceKind: EntitlementVoucherSourceKind
  periodKey?: string
  page: number
  pageSize: number
  status?: VoucherEffectiveStatus
  q?: string
}

export type CampaignVouchersResponseDto = {
  summary: CampaignVoucherSummaryDto
  items: CampaignVoucherItemDto[]
  pagination: {
    page: number
    pageSize: number
    total: number
  }
}

// ============================================================================
// 月度重置规则枚举与 DTO
// ============================================================================

export const MONTHLY_QUOTA_TIERS = ['free'] as const
export type MonthlyQuotaTier = (typeof MONTHLY_QUOTA_TIERS)[number]

export const MONTHLY_QUOTA_RULE_STATUSES = ['active', 'scheduled', 'cancelled', 'superseded'] as const
export type MonthlyQuotaRuleStatus = (typeof MONTHLY_QUOTA_RULE_STATUSES)[number]

export const MONTHLY_QUOTA_RULE_DISPLAY_STATUSES = [
  'scheduled',
  'active',
  'historical',
  'cancelled',
  'superseded',
] as const
export type MonthlyQuotaRuleDisplayStatus = (typeof MONTHLY_QUOTA_RULE_DISPLAY_STATUSES)[number]

export type MonthlyQuotaRuleDto = {
  id: string
  tier: MonthlyQuotaTier
  effectivePeriodKey: string
  monthlyUnits: number
  status: MonthlyQuotaRuleStatus
  displayStatus: MonthlyQuotaRuleDisplayStatus
  note: string | null
  createdBy?: string | null
  operatorName: string
  createdAt: string
  updatedAt?: string
}

export type MonthlyPeriodStatsDto = {
  activatedUsers: number
  totalGrantedUnits: number
  totalUsedUnits: number
  redemptionRate: number
}

export type MonthlyRuleTierOverviewDto = {
  currentRule: MonthlyQuotaRuleDto | null
  scheduledRule: MonthlyQuotaRuleDto | null
  periodStats: MonthlyPeriodStatsDto
}

export type MonthlyRulesResponseDto = {
  currentPeriodKey: string
  nextPeriodKey: string
  statsPeriodKey: string
  tiers: Record<MonthlyQuotaTier, MonthlyRuleTierOverviewDto>
  history: MonthlyQuotaRuleDto[]
}

export type ScheduleMonthlyRuleRequest = {
  monthlyUnits: number
  note?: string | null
}
