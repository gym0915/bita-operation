module: src/pages/plating/
level: L2
parent: ../AGENTS.md
members:
  SourceDownloadButton.tsx: 表格与预览卡共用的单图下载按钮与多图下载菜单，独立显示进度与失败提示
  PlainPlatesPage.tsx: 素盘管理主页面（/plating/plain-plates），提供搜索、启停筛选、关联器物数统计与原图下载/高清预览/新建/编辑编排
  PlainPlateDrawer.tsx: 素盘新建与编辑一体化抽屉，直传 slot=plain 素盘底图并维护器型/形状/内圈/视角与排序状态
  PlainPlateSelector.tsx: 关联素盘下拉选择器，展示缩略图、名称、器型/形状/视角/尺寸及已选预览卡
  PlatingPage.tsx: 器物运营管理主页面（/plating/vessels），提供搜索、状态筛选、含关联素盘名称的器物表格、完整盘、纹理、关联素盘下载与新建/编辑/预览编排
  CreatePlateDrawer.tsx: 新建器物抽屉，必选关联素盘并直传纹理/完整盘两图及缩略图后落库发布
  EditPlateDrawer.tsx: 编辑器物抽屉，支持切换关联素盘、修改参数状态及可选重传替换纹理图或完整盘子图
  PreviewPlateModal.tsx: 三图高清预览与模拟食物摆盘预览弹窗，展示关联素盘/纹理/完整盘原图及元信息，支持分图下载
  SlotImageUploader.tsx: 通用槽位图片上传卡片，支持单槽位（plain）与双槽位（texture/complete）透明底预览、规格展示与替换撤销
  PlateMetaFormFields.tsx: 1:1 对齐 iOS vessels.json 的器物参数表单，锁定素盘继承的 4 项基础属性并支持 JSON 一键回填
  plate-form-utils.ts: 器物表单双向序列化、Hex 颜色规范化、vessels.json 解析与单槽位上传编排工具
[PROTOCOL]: Update this header on change, then check AGENTS.md
