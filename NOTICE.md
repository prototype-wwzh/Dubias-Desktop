# 致谢与来源说明

## 上游项目

本应用的检测引擎、指纹参考库与界面设计来自开源项目 **Dubias**：

- 仓库：<https://github.com/Ikaleio/dubias>
- 许可证：MIT（原文见 [`licenses/upstream-MIT.txt`](./licenses/upstream-MIT.txt)，Copyright (c) 2026 xqy2006）
- 网页版：<https://lm.ikale.io>

## 本仓库使用的上游内容

| 路径 | 说明 |
| --- | --- |
| `shared/` | 指纹打分器、检测器解码、题目生成、API 请求解析等共享实现（原样引入） |
| `web/src/` | 检测界面源码。在桌面上做本地化适配，见下方“桌面版改动” |
| `worker/main.js`、`worker/wrangler.json` | 界面复用其中的自定义请求头校验逻辑；桌面版不再包含代理功能 |
| `web/public/data/` | 由上游参考数据（`data/unified_reference.jsonl`、`data/unified_bank.json`、`data/shared_detector.bin` 等）经 `sync-data` 生成的压缩指纹库：90 个型号、4,393 条参考样本。上游仓库的 `data/` 原始数据体积约 66 MB，本仓库不重复收录，仅提交构建所需的压缩产物 |
| `web/src/assets/branding/`、`web/public/fonts/` | 上游品牌图标与表情字体（均为 MIT 仓库内容） |

## 桌面版改动

相对上游 `web/`，本仓库做了以下面向桌面的调整（均位于 `web/src/`、`web/index.html`、`web/vite.config.ts`）：

1. **桌面外壳**：新增 `electron/`（主进程、预加载脚本），窗口采用无边框模式（`frame: false`），顶栏即标题栏可拖动，最小化 / 最大化或还原 / 关闭按钮由页面自绘（`web/src/components/window-controls.tsx`），与页面处于同一绘制层。
2. **主进程网络桥**：界面中的跨域 `fetch` 统一交给主进程转发（`electron/main.cjs` 的 `dubias:net-*` 通道 + `web/src/lib/desktop.ts`），不受浏览器 CORS 限制，也支持自定义 `User-Agent` 等浏览器保留请求头；SSE 流式响应逐块回传渲染进程；重定向由主进程手动控制（同源与 http→https 同主机升级最多跟随 5 次，`redirect: 'error'` 策略下跨站跳转拦截并说明原因、剥离密钥头的 `follow` 才跟随跨源地址）；主进程网络错误信息透传至界面“查看错误详情”。
3. **移除网站专属内容**：移除统计脚本（Rybbit）、站点代理与代理设置面板、Worker 部署入口、“CLI 版本”横幅、赞助商链接、GitHub 仓库与 Star 提示、在线文档链接；`telemetry.ts` 改为空实现。
4. **界面与文案桌面化**：品牌副标题改为“模型检测 · 桌面版”；页脚改为本机说明与“关于 Dubias 桌面版”入口（原生对话框）；结果页与导出图片中的站点署名改为本机引擎；简体中文与繁体中文分别使用对应简繁文案；六种语言中的连接失败说明与本地存储说明改为桌面直连语境（去除浏览器 CORS、“连接方式”代理、自定义 User-Agent 需代理及浏览器站点存储等网页表述）。
5. **首次使用须知**：保留三条声明原文，将逐题阅读测验简化为一次点击确认。
6. **API 配置面板简化与草稿自动记忆**：基础区只保留接口地址、API Key、模型三项必填并加一句操作提示；接口协议、推理强度、服务等级、自定义请求头、六个开关与配置预设管理收进默认折叠的“高级设置”（当前配置偏离默认值时自动展开）；初始配置改为空白「默认配置」，不再预填上游的 OpenRouter 服务商名与接口地址；在 `config.ts` 中以独立本地存储键自动保存当前选中项与未加入列表的草稿，重启后恢复（预设列表本身仍只在点「保存」时写入）；导出配置默认不写入 API Key（`profile-file.ts` 的 `includeApiKey` 默认为 `false`），含明文 Key 导出需先经确认弹窗选择。
7. **新手指引与大白话注解**：新增 `web/src/components/guide-dialog.tsx`（三步新手指引，首次确认使用须知后自动出现一次，顶栏「新手指引」可随时重开；型号数读取内置库实际型号数）与 `web/src/plain.ts`（简体中文 / 繁体中文 / 英文大白话文案，其余语言回退英文）；检测页顶部加入随模式变化的“怎么用”步骤提示，结果面板加入一句话大白话解读，接口协议补充小字说明。
8. **构建配置**：`web/vite.config.ts` 仅保留界面构建所需插件，不注入统计脚本与代理插件；旗帜表情字体只读取本地文件。
9. **Agent 接入（新增 `agent/` 与本地 HTTP API / MCP）**：在 `agent/` 中封装无界面检测与本地离线打分核心（直接调用 `shared/` 的 `testApi` 与 `analyzeSharedOutputs`、复用 `worker/main.js` 的请求头校验、直接读取本地内置指纹库而不使用上游 SDK 的联网下载逻辑），编译为自包含的 `electron/agent-api.cjs`（随安装包附于 `resources/agent/`）。对外提供两种接入方式：① stdio MCP 服务（`electron/mcp-server.cjs`，标准 JSON-RPC 2.0，提供离线打分、实时检测、拉取模型、查参考库与非敏感档案管理等 7 个工具）；② 桌面主进程内嵌本地 HTTP API（仅绑定 `127.0.0.1`、随机 Bearer 令牌鉴权、拒绝浏览器 `Origin` 请求、限制并发与请求体大小），支持直接传参、`profile` 非敏感档案及 `desktopProfileId` 借用桌面预设内存代跑，所有输出与错误均经密钥脱敏，档案文件不写入 `apiKey`。界面页脚新增「Agent 接入」弹窗用于查看令牌与复制 MCP 配置。

除 `shared/` 保持原样外，其余上游文件均可在上游仓库的对应路径下找到原始版本用于比对。

## 许可结构说明

- **上游 MIT 部分**：`shared/` 中的上游打分引擎与协议实现、参考指纹数据、上游原始代码与品牌素材按上游 MIT 许可证授权（原文见 [`licenses/upstream-MIT.txt`](./licenses/upstream-MIT.txt)，Copyright (c) 2026 xqy2006）。上游 MIT 许可证授予的权利不因本仓库自定义条款而缩减。
- **桌面版整体与新增、修改部分**：桌面版整体编排、主进程桌面外壳（`electron/`）、新增的桌面组件与大白话文案、桌面适配修改部分按根目录 [`LICENSE`](./LICENSE)（Dubias Desktop 免费使用许可证）授权：个人与团队免费使用（含内部工作用途），禁止销售与冒充原创。
- `package.json` 的 `license` 字段写为 `SEE LICENSE IN LICENSE`（SPDX 规范中引用自定义许可证文件的标准写法）；安装包内同样包含 `LICENSE`、`licenses/upstream-MIT.txt` 与 `NOTICE.md`。

## 第三方组件

- [Electron](https://www.electronjs.org/)（MIT）—— 桌面运行时
- [React](https://react.dev/)、[Vite](https://vite.dev/)、[Tailwind CSS](https://tailwindcss.com/)、[Base UI](https://base-ui.com/)、[Framer Motion](https://motion.dev/)、[Sonner](https://sonner.emilkow.dev/)、[Lucide](https://lucide.dev/) 等 —— 界面依赖，详见 `web/package.json`
- [Geist](https://vercel.com/font)、[Noto Sans SC / Noto Serif SC](https://fonts.google.com/noto)（SIL OFL 1.1）—— 界面字体
- [Twemoji Country Flags](https://github.com/jdecked/twemoji)（CC-BY 4.0，许可文本见 `web/public/fonts/twemoji-country-flags-LICENSE.txt`）
