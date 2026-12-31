/**
 * [INPUT]: 依赖 antd Form/Input/Select/AutoComplete/ColorPicker/Radio/Divider/Tag、@/lib/constants、@/types/plating 与 ./plate-form-utils。
 * [OUTPUT]: 导出器物参数表单区块组件 PlateMetaFormFields（含素盘继承字段锁定、vessels.json 一键回填与主题配色选择器）。
 * [POS]: 供新建器物抽屉与编辑器物抽屉共享的可视化参数表单，1:1 对齐 iOS vessels.json 结构并锁定由关联素盘继承的器型/形状/视角属性。
 * [PROTOCOL]: Update this header on change, then check AGENTS.md
 */
import { CodeOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import {
  Alert,
  App as AntdApp,
  AutoComplete,
  Button,
  Col,
  ColorPicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd'
import type { FormInstance } from 'antd'
import { useState } from 'react'
import {
  DEFAULT_THEME_PRIMARY_COLOR,
  VESSEL_COLOR_SUGGESTIONS,
  VESSEL_INNER_SHAPE_OPTIONS,
  VESSEL_MATERIAL_OPTIONS,
  VESSEL_PATTERN_OPTIONS,
  VESSEL_PATTERN_PLACEMENT_OPTIONS,
  VESSEL_SHAPE_OPTIONS,
  VESSEL_STYLE_OPTIONS,
  VESSEL_TYPE_OPTIONS,
  VESSEL_VIEW_ANGLE_OPTIONS,
  VESSEL_VISUAL_COMPLEXITY_OPTIONS,
} from '@/lib/constants'
import {
  normalizeHexColor,
  parseVesselsJsonToFormPatch,
  type PlateFormValues,
} from '@/pages/plating/plate-form-utils'
import type { PlainPlateDto } from '@/types/plating'

const SAMPLE_VESSEL_JSON = `{
  "name": "莫奈睡莲圆盘",
  "nameEn": "Monet Lily Round Plate",
  "vesselType": "plate",
  "shape": "circle",
  "innerShape": "circle",
  "material": "ceramic",
  "viewAngle": "top",
  "primaryColor": "blue",
  "innerColor": "white",
  "themePrimaryColor": { "light": "#E8F1F8", "dark": "#1E2A36" },
  "secondaryColors": [{ "name": "yellow", "light": "#FFF8DC", "dark": "#3A321C" }],
  "style": ["artistic", "vintage"],
  "pattern": "abstract_waves",
  "visualComplexity": "medium",
  "patternPlacement": "full"
}`

// ============================================================================
// ColorPicker + Hex 联动输入框
// ============================================================================

type HexColorInputProps = {
  value?: string
  onChange?: (next: string) => void
  fallback: string
  disabled?: boolean
  placeholder?: string
}

function HexColorInput({
  value,
  onChange,
  fallback,
  disabled = false,
  placeholder,
}: HexColorInputProps) {
  const safeHex = normalizeHexColor(value, fallback)

  return (
    <Space.Compact style={{ width: '100%' }}>
      <ColorPicker
        disabled={disabled}
        disabledAlpha
        value={safeHex}
        onChange={(color) => onChange?.(color.toHexString().toUpperCase())}
      />
      <Input
        disabled={disabled}
        value={value ?? ''}
        placeholder={placeholder ?? fallback}
        maxLength={9}
        onChange={(e) => onChange?.(e.target.value)}
        onBlur={() => onChange?.(normalizeHexColor(value, fallback))}
        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
      />
    </Space.Compact>
  )
}

// ============================================================================
// 盘子参数表单主体
// ============================================================================

type PlateMetaFormFieldsProps = {
  form: FormInstance<PlateFormValues>
  mode: 'create' | 'edit'
  disabled?: boolean
  selectedPlainPlate?: PlainPlateDto | null
  onExtraMetaMerged?: (extraMeta: Record<string, unknown>) => void
}

export default function PlateMetaFormFields({
  form,
  mode,
  disabled = false,
  selectedPlainPlate = null,
  onExtraMetaMerged,
}: PlateMetaFormFieldsProps) {
  const { message } = AntdApp.useApp()
  const [jsonPanelOpen, setJsonPanelOpen] = useState(false)
  const [jsonDraft, setJsonDraft] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  const colorOptions = VESSEL_COLOR_SUGGESTIONS.map((c) => ({ value: c, label: c }))

  const handleApplyVesselsJson = () => {
    setJsonError(null)
    try {
      const { patch, extraMeta } = parseVesselsJsonToFormPatch(jsonDraft)
      const nextPatch: Partial<PlateFormValues> = { ...patch }
      // 编辑态禁止通过 JSON 覆盖不可变更的 code
      if (mode === 'edit') {
        delete nextPatch.code
      }
      // 素盘继承的 4 项基础物理属性由关联素盘决定，不被 JSON 覆盖
      delete nextPatch.vesselType
      delete nextPatch.shape
      delete nextPatch.innerShape
      delete nextPatch.viewAngle

      const appliedCount = Object.keys(nextPatch).length
      if (appliedCount > 0) {
        form.setFieldsValue(nextPatch)
      }
      if (Object.keys(extraMeta).length > 0) {
        onExtraMetaMerged?.(extraMeta)
      }
      message.success(
        appliedCount > 0
          ? `已成功回填 ${appliedCount} 项器物独有参数（器型/形状/视角保持继承自所选素盘）`
          : '已保留关联素盘继承属性，未检测到需回填的器物独有参数',
      )
      setJsonPanelOpen(false)
      setJsonDraft('')
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : 'JSON 解析失败')
    }
  }

  return (
    <div>
      {/* 顶部 JSON 一键回填栏 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <Typography.Text strong style={{ fontSize: 15 }}>
          3. 器物参数配置（1:1 对齐 vessels.json）
        </Typography.Text>

        <Button
          size="small"
          icon={<CodeOutlined />}
          type={jsonPanelOpen ? 'primary' : 'default'}
          ghost={jsonPanelOpen}
          disabled={disabled}
          onClick={() => {
            setJsonPanelOpen((prev) => !prev)
            setJsonError(null)
          }}
        >
          粘贴 vessels.json 一键回填
        </Button>
      </div>

      {jsonPanelOpen && (
        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 10,
            border: '1px solid var(--bita-border)',
            background: '#f8faf8',
          }}
        >
          <Space direction="vertical" size={8} style={{ width: '100%' }}>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              粘贴 iOS <code>vessels.json</code> 中的单个盘子 JSON 对象，点击解析即可自动填满下方全部参数。
            </Typography.Text>

            {jsonError && <Alert type="error" showIcon message={jsonError} />}

            <Input.TextArea
              rows={6}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              placeholder={SAMPLE_VESSEL_JSON}
              disabled={disabled}
              style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button
                size="small"
                onClick={() => {
                  setJsonPanelOpen(false)
                  setJsonError(null)
                }}
              >
                收起
              </Button>
              <Button size="small" type="primary" onClick={handleApplyVesselsJson}>
                解析并回填表单
              </Button>
            </div>
          </Space>
        </div>
      )}

      {/* 基础信息 */}
      <Divider orientation="left" orientationMargin={0} style={{ margin: '8px 0 12px', fontSize: 13 }}>
        基础信息
      </Divider>

      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item
            label="中文名称"
            name="name"
            rules={[
              { required: true, whitespace: true, message: '请输入盘子中文名称' },
              { max: 100, message: '名称不超过 100 个字符' },
            ]}
          >
            <Input placeholder="例如：景德镇素白圆盘" maxLength={100} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label="英文名称"
            name="nameEn"
            rules={[{ max: 120, message: '英文名称不超过 120 个字符' }]}
          >
            <Input placeholder="例如：Porcelain White Plate" maxLength={120} />
          </Form.Item>
        </Col>

        {mode === 'create' ? (
          <Col xs={24} sm={12}>
            <Form.Item
              label="自定义 Code（选填）"
              name="code"
              tooltip="留空由后端自动生成唯一编码"
              rules={[
                {
                  pattern: /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/,
                  message: '仅支持字母、数字、下划线和短横线，长度 2-64',
                },
              ]}
            >
              <Input placeholder="留空自动生成，如 vessel_cloud_01" maxLength={64} />
            </Form.Item>
          </Col>
        ) : (
          <Col xs={24} sm={12}>
            <Form.Item label="发布状态" name="status">
              <Radio.Group optionType="button" buttonStyle="solid">
                <Radio.Button value="published">已发布</Radio.Button>
                <Radio.Button value="retired">已下架</Radio.Button>
              </Radio.Group>
            </Form.Item>
          </Col>
        )}

        <Col xs={24} sm={12}>
          <Form.Item
            label="排序权重"
            name="sortOrder"
            tooltip="数值越小越靠前，支持负数置顶"
            rules={[{ required: true, message: '请输入排序权重' }]}
          >
            <InputNumber min={-100000} max={100000} style={{ width: '100%' }} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label="是否 Pro 限定"
            name="isPro"
            valuePropName="checked"
            tooltip="开启后前端展示 Pro 限定标识，非会员保存摆盘将触发升级引导"
          >
            <Switch checkedChildren="Pro" unCheckedChildren="免费" />
          </Form.Item>
        </Col>
      </Row>

      {/* 器皿属性（4 项由关联素盘自动继承并锁定，材质归属器物独立维护） */}
      <Divider orientation="left" orientationMargin={0} style={{ margin: '8px 0 12px', fontSize: 13 }}>
        <Space size={8}>
          <span>器皿属性</span>
          <Tag color={selectedPlainPlate ? 'blue' : 'default'} style={{ margin: 0, fontSize: 11 }}>
            {selectedPlainPlate
              ? `器型 / 形状 / 视角已继承自素盘「${selectedPlainPlate.name}」`
              : '器型 / 形状 / 视角将在选定素盘后自动继承'}
          </Tag>
        </Space>
      </Divider>

      <Row gutter={12}>
        <Col xs={24} sm={8}>
          <Form.Item
            label="器皿类型（vesselType）"
            name="vesselType"
            tooltip="由关联素盘自动继承并锁定"
            rules={[{ required: true, message: '请先选择关联素盘' }]}
          >
            <Select disabled options={[...VESSEL_TYPE_OPTIONS]} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item
            label="外轮廓形状（shape）"
            name="shape"
            tooltip="由关联素盘自动继承并锁定"
            rules={[{ required: true, message: '请先选择关联素盘' }]}
          >
            <Select disabled options={[...VESSEL_SHAPE_OPTIONS]} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item
            label="内圈形状（innerShape）"
            name="innerShape"
            tooltip="由关联素盘自动继承并锁定"
          >
            <Select disabled allowClear placeholder="无内圈" options={[...VESSEL_INNER_SHAPE_OPTIONS]} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label="材质（material）"
            name="material"
            rules={[{ required: true, message: '请选择材质' }]}
          >
            <Select options={[...VESSEL_MATERIAL_OPTIONS]} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label="视角（viewAngle）"
            name="viewAngle"
            tooltip="由关联素盘自动继承并锁定"
            rules={[{ required: true, message: '请先选择关联素盘' }]}
          >
            <AutoComplete
              disabled
              options={[...VESSEL_VIEW_ANGLE_OPTIONS]}
              placeholder="默认 top"
            />
          </Form.Item>
        </Col>
      </Row>

      {/* 主题配色 */}
      <Divider orientation="left" orientationMargin={0} style={{ margin: '8px 0 12px', fontSize: 13 }}>
        主题配色
      </Divider>

      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item label="主色名（primaryColor）" name="primaryColor">
            <AutoComplete
              options={colorOptions}
              placeholder="如 blue / yellow / pink / beige / white"
              allowClear
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item label="内圈色名（innerColor，可选）" name="innerColor">
            <AutoComplete
              options={colorOptions}
              placeholder="留空表示不单独指定内圈色"
              allowClear
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item label="浅色模式主题色（themePrimaryColor.light）" name="themePrimaryColorLight">
            <HexColorInput
              disabled={disabled}
              fallback={DEFAULT_THEME_PRIMARY_COLOR.light}
              placeholder="#FFF1E8"
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item label="深色模式主题色（themePrimaryColor.dark）" name="themePrimaryColorDark">
            <HexColorInput
              disabled={disabled}
              fallback={DEFAULT_THEME_PRIMARY_COLOR.dark}
              placeholder="#30221B"
            />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item label="辅助配色（secondaryColors）" style={{ marginBottom: 12 }}>
        <Form.List name="secondaryColors">
          {(fields, { add, remove }) => (
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              {fields.map((field) => (
                <Row key={field.key} gutter={8} align="middle">
                  <Col xs={24} sm={6}>
                    <Form.Item
                      name={[field.name, 'name']}
                      style={{ marginBottom: 0 }}
                      rules={[{ required: true, whitespace: true, message: '填色名' }]}
                    >
                      <AutoComplete options={colorOptions} placeholder="色名（如 gold）" />
                    </Form.Item>
                  </Col>
                  <Col xs={11} sm={8}>
                    <Form.Item name={[field.name, 'light']} style={{ marginBottom: 0 }}>
                      <HexColorInput
                        disabled={disabled}
                        fallback={DEFAULT_THEME_PRIMARY_COLOR.light}
                        placeholder="浅色 Hex"
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={11} sm={8}>
                    <Form.Item name={[field.name, 'dark']} style={{ marginBottom: 0 }}>
                      <HexColorInput
                        disabled={disabled}
                        fallback={DEFAULT_THEME_PRIMARY_COLOR.dark}
                        placeholder="深色 Hex"
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={2} sm={2} style={{ textAlign: 'right' }}>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      disabled={disabled}
                      onClick={() => remove(field.name)}
                      aria-label="删除辅助色"
                    />
                  </Col>
                </Row>
              ))}

              <Button
                type="dashed"
                size="small"
                icon={<PlusOutlined />}
                disabled={disabled}
                onClick={() =>
                  add({
                    name: '',
                    light: DEFAULT_THEME_PRIMARY_COLOR.light,
                    dark: DEFAULT_THEME_PRIMARY_COLOR.dark,
                  })
                }
              >
                添加辅助配色
              </Button>
            </Space>
          )}
        </Form.List>
      </Form.Item>

      {/* 风格与花纹 */}
      <Divider orientation="left" orientationMargin={0} style={{ margin: '8px 0 12px', fontSize: 13 }}>
        风格与花纹
      </Divider>

      <Row gutter={12}>
        <Col xs={24}>
          <Form.Item label="风格标签（style，可多选或自定义输入）" name="style">
            <Select
              mode="tags"
              placeholder="选择或输入风格标签，如 artistic、modern、minimalist"
              options={[...VESSEL_STYLE_OPTIONS]}
              tokenSeparators={[',', '，']}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item label="花纹（pattern）" name="pattern">
            <AutoComplete
              options={[...VESSEL_PATTERN_OPTIONS]}
              placeholder="选择或输入花纹类型"
              allowClear
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item label="视觉复杂度（visualComplexity）" name="visualComplexity">
            <Select options={[...VESSEL_VISUAL_COMPLEXITY_OPTIONS]} />
          </Form.Item>
        </Col>

        <Col xs={24} sm={8}>
          <Form.Item label="花纹分布（patternPlacement）" name="patternPlacement">
            <Select options={[...VESSEL_PATTERN_PLACEMENT_OPTIONS]} />
          </Form.Item>
        </Col>
      </Row>
    </div>
  )
}
