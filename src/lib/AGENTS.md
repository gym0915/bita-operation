module: src/lib/
level: L2
parent: ../AGENTS.md
members:
  download.ts: 通过 Fetch 与 Blob 下载原图，清理文件名并识别扩展名，失败时打开原图
  constants.ts: 上传体积/尺寸/MIME 常量、素盘与器物槽位配置、iOS vessels.json 参数枚举映射、用户筛选与模型统计常量
  format.ts: 文件体积、百分比（含空值占位）、日期时间与短日期格式化纯函数
  image-preprocess.ts: 浏览器端读取图片宽高、计算原图 SHA-256 并按需用 Canvas 生成 320px WebP 缩略图与哈希
[PROTOCOL]: Update this header on change, then check AGENTS.md
