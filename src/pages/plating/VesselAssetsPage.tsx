/**
 * [INPUT]: 依赖 antd Tabs、react-router-dom useSearchParams、./PlatingPage 与 ./PlainPlatesPage。
 * [OUTPUT]: 导出「器物素材」双 Tab 聚合页面组件 VesselAssetsPage（器物管理 / 素盘管理）。
 * [POS]: 左侧「素材管理 → 器物素材」路由入口，在同一页面内以双 Tab 统一编排器物与素盘运营。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { Tabs } from 'antd'
import { useSearchParams } from 'react-router-dom'
import PlainPlatesPage from '@/pages/plating/PlainPlatesPage'
import PlatingPage from '@/pages/plating/PlatingPage'

type VesselAssetTab = 'vessels' | 'plain-plates'

function parseTab(raw: string | null): VesselAssetTab {
  return raw === 'plain-plates' ? 'plain-plates' : 'vessels'
}

export default function VesselAssetsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = parseTab(searchParams.get('tab'))

  return (
    <Tabs
      activeKey={activeTab}
      onChange={(nextKey) => {
        setSearchParams({ tab: nextKey }, { replace: true })
      }}
      destroyInactiveTabPane={false}
      items={[
        {
          key: 'vessels',
          label: '器物管理',
          children: <PlatingPage />,
        },
        {
          key: 'plain-plates',
          label: '素盘管理',
          children: <PlainPlatesPage />,
        },
      ]}
    />
  )
}
