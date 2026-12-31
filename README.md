# Dubias 桌面版

> 让模型随手写几百个整数，在本机识别 API 或聊天模型背后的真实型号。

**Dubias 桌面版** 是基于开源项目 [Dubias](https://github.com/Ikaleio/dubias) 的 Windows 桌面应用（Electron）。检测引擎与指纹参考库全部内置，**指纹比对完全离线在本机完成**；界面为简体中文（同时提供繁體中文、English、日本語、Français、Русский），支持浅色 / 深色主题。

![首页（浅色）](docs/screenshots/home-light.png)

## 它能做什么

同一个模型即使被要求“随机”列数字，也会对特定数字、区间和尾数表现出稳定的偏好——这就是它的数字指纹。本应用让你向待测模型提两道题（约 300 个 1–355 的整数），再把回答与内置的 **90 个型号、4,393 条参考样本** 比对，给出最接近的型号和置信度。

典型用途：

- 核对第三方 API / 中转站实际提供的模型是否与宣称一致；
- 比较同一模型在不同渠道、不同参数下的表现；
- 了解某个模型在参考库中的“近邻”与指纹特征。

> 参考库只包含已收录的型号；排名反映的是库内行为相似度，**不能单独证明或否定模型身份**。若真实型号不在库内，仍会有别的型号排在前面。请结合多轮检测与其他证据判断，不要将结果作为指控、投诉或索赔的唯一依据。

## 功能

- **手动检测**：复制题目到任意聊天窗口，粘贴原始回答，本机打分；支持 1–3 条回答，满 3 条给出置信度。
- **API 自动检测**：填写接口地址、API Key 与模型，应用直接向接口发起流式请求并自动验证。
  - 支持 Chat Completions、Responses、Anthropic Messages、Gemini API 四种接口协议；
  - 流式输出、并行请求、宽松模式（达到目标数字数自动截断）、取样后自动验证；
  - 可选的**分词器探测**与**图片模式**（把提示词画成图片发送，降低被关键词路由的概率）；
  - 配置面板默认只展示三项必填（接口地址、API Key、模型）；接口协议、推理强度、服务等级、自定义请求头、取样开关与配置预设收进可折叠的“高级设置”，当某项高级设置偏离默认值时自动展开；
  - 首次启动不预置任何服务商：初始为空白「默认配置」（接口地址、API Key、模型均未填写），接口地址按你所用服务商或中转站填写即可，输入框显示通用示例地址 `https://api.example.com/v1`；
  - 当前正在填写的内容（含 API Key 与高级选项）会自动保存在本机、重启后自动恢复，不必先手动保存；首次启动仍为空白「默认配置」；
  - 多套 API 配置预设：点「保存」把当前配置加入列表，可重命名、复制、删除、导入与导出；导出时默认不包含 API Key，需要包含明文密钥时须显式确认；
  - 请求由主进程直接发往所填接口，不受浏览器 CORS 限制，支持自定义 `User-Agent` 等请求头；同源跳转自动跟随，跨站跳转默认拦截以防密钥泄露；连接失败时“查看错误详情”显示底层网络原因。
- **新手指引与大白话注解**：首次确认《使用须知》后自动弹出三步新手指引（做什么 / 两种用法 / 怎么看结果），之后可从顶栏「新手指引」随时重开；检测页顶部按模式显示“怎么用”① ② ③ 步骤条；结果面板给出一句话大白话解读；高级设置里的接口协议等也配了小字说明。
- **结果面板**：最接近的型号与置信度、库内排名、指纹色图、异常分布提示；可导出结果 JSON 与结果图片。
- **样本库**：浏览 90 个型号的参考样本、指纹色图、最近邻型号与采集来源，支持搜索、筛选、排序与导出。
- **桌面体验**：无边框窗口与可拖动标题栏、自绘最小化 / 最大化（还原）/ 关闭按钮（与页面同一层，提示气泡与菜单可正常浮在按钮之上）、窗口位置记忆、单实例、系统“另存为”导出、外链使用系统浏览器打开。
- **Agent 接入（MCP 与本地 HTTP API）**：支持让 AI Agent（Claude Desktop、WorkBuddy、Cursor 等）通过 **MCP** 自动发起检测、离线打分、拉取模型列表和管理非敏感配置；也支持其他软件通过桌面应用开放的**本地 HTTP API**（只监听 `127.0.0.1`，随机令牌鉴权）调用检测与设置能力。密钥只在当次请求内存中使用，配置档案永不保存 API Key。
- **零遥测**：不收集任何使用数据；除你主动填写的 API 接口外不发起外部请求（MCP 与本地 API 使用的指纹库同样直接读本地内置文件，不从网上下载）。

### 截图

| 新手指引（首次启动自动弹出，可随时从顶栏重开） | API 配置（默认只显示三项必填） |
| --- | --- |
| ![新手指引](docs/screenshots/guide.png) | ![API 配置](docs/screenshots/api-config.png) |

| API 自动检测结果 | 手动检测结果 |
| --- | --- |
| ![API 检测结果](docs/screenshots/api-result.png) | ![手动检测结果](docs/screenshots/manual-result.png) |

| 深色主题 | 首页（手动模式，顶部带“怎么用”提示） |
| --- | --- |
| ![深色主题](docs/screenshots/api-result-dark.png) | ![首页](docs/screenshots/home-light.png) |

| 样本库（深色） | 模型详情 |
| --- | --- |
| ![样本库](docs/screenshots/library-dark.png) | ![模型详情](docs/screenshots/library-model-dark.png) |

首次启动的使用须知弹窗见 [`docs/screenshots/first-run.png`](docs/screenshots/first-run.png)。

## 安装

从 Releases 下载（Windows 10 / 11，x64）：

| 文件 | 说明 |
| --- | --- |
| `Dubias-Setup-1.0.0.exe` | 安装版：可选择安装目录，创建桌面与开始菜单快捷方式 |
| `Dubias-1.0.0-win-x64-portable.zip` | 免安装版：解压后运行 `Dubias.exe`（配置仍保存在 `%APPDATA%\Dubias`，不随解压目录移动） |

安装包未做商业代码签名，首次运行时 Windows SmartScreen 可能提示“未知发布者”，选择“更多信息 → 仍要运行”即可，或自行从源码构建。

## 与网页版的差异

桌面版并非网页的简单套壳，主要改动见 [`NOTICE.md`](NOTICE.md)：

- 移除统计脚本、站点代理与代理设置、Worker 部署入口、CLI 横幅、赞助链接、GitHub Star 提示与在线文档入口；
- 跨域请求改由主进程转发，不再受浏览器 CORS 限制，自定义 `User-Agent` 等请求头也可以正常发送；重定向由主进程手动处理：同源与 `http→https` 同主机升级自动跟随（最多 5 次），跨站跳转在 `redirect: 'error'` 策略下拦截并提示改为最终地址（避免 `x-api-key` 等非标准密钥头随跳转泄露），`follow` 策略跨站跟随前剥离密钥头；连接失败、证书异常、跳转拦截等底层原因透传到界面“查看错误详情”；
- 无边框窗口（`frame: false`）+ 顶栏自绘窗口控制按钮：最小化 / 最大化或还原 / 关闭由页面绘制并随主题变色，和页面内容处于同一绘制层，提示气泡与下拉菜单可以盖在按钮之上；顶栏可拖动；
- 首次使用须知由逐题测验改为一次点击确认，确认后接着弹出三步“新手指引”（新增 `web/src/components/guide-dialog.tsx` 与 `web/src/plain.ts` 大白话文案，顶栏加入「新手指引」入口）；
- 检测页顶部增加随模式变化的“怎么用”步骤提示，结果面板增加一句话大白话解读，接口协议补充小字说明；
- API 配置面板重新分层：基础区只保留三项必填并加一句操作提示，其余选项折叠进“高级设置”（已在原面板中改排，非新增功能）；当前填写内容自动保存在本机并在重启恢复，点「保存」才加入配置预设列表；导出配置默认不含 API Key，含 Key 导出需二次确认；
- 初始配置改为空白「默认配置」，移除上游预填的 OpenRouter 服务商与地址，公开仓库不再默认绑定任何第三方服务商；
- 新手指引与大白话注解分别提供简/繁中文与英文（其余语言回退英文），六种语言的连接错误与本地存储说明按桌面语境重写（去除“本站代理 / 浏览器 CORS / 连接方式”等措辞），结果与导出图片的署名改为本机引擎；
- 严格的内容安全策略（CSP）与上下文隔离，渲染进程不接触 Node；渲染进程异常退出时给出重新加载提示。

## 开发

环境要求：Windows 10/11 x64、[Bun](https://bun.sh/) ≥ 1.4（用于安装依赖与运行脚本）、Node.js ≥ 22。

```bash
bun install            # 安装依赖（Electron 45、界面依赖等）
bun run dev            # 构建界面并启动桌面应用
bun run build:web      # 仅构建界面（输出到 web/dist）
bun run typecheck      # TypeScript 类型检查
bun run pack           # 打包为免安装目录（release/win-unpacked）
bun run dist           # 生成 NSIS 安装包与便携 zip（release/）
```

可选环境变量：

| 变量 | 作用 |
| --- | --- |
| `DUBIAS_USER_DATA=<目录>` | 使用独立的配置与缓存目录（绿色运行、自动化测试） |
| `DUBIAS_DISABLE_GPU=1` | 关闭硬件加速后再启动（显卡驱动异常或远程桌面环境） |
| `DUBIAS_API_PORT=<端口>` | 指定本地 Agent HTTP API 监听端口（默认 17365，被占用时自动顺延；设为 0 表示随机分配空闲端口） |
| `DUBIAS_DISABLE_AGENT_API=1` | 关闭桌面应用启动时自带的本地 HTTP API 服务（不影响界面使用与独立 MCP） |
| `DUBIAS_API_KEY=<密钥>` | 仅供 MCP 或本地 API 在调用方未显式传 `apiKey` 参数时读取的环境变量（由调用方自行在运行环境中设置，不会写入应用文件） |

### 目录结构

```
electron/            主进程（窗口、app:// 协议、网络桥、本地 Agent HTTP API 挂载）与预加载脚本
agent/               Agent 接入源码（核心引擎封装 core.ts、本地 HTTP 服务 http.ts、stdio MCP mcp.ts、构建脚本 build.ts）
electron/agent-api.cjs    由 agent/ 预编译出的自包含引擎包（已提交仓库，Node/Electron 可直接加载，无需安装额外依赖）
electron/mcp-server.cjs   stdio MCP 启动入口脚本
web/                 检测界面（React + Vite + Tailwind，源自上游 web/ 并做桌面适配）
  src/plain.ts       新手指引与大白话注解文案（简体中文 / 繁体中文 / 英文，其余语言回退英文）
  public/data/       内置压缩指纹库（90 个型号、4,393 条参考样本）
  public/theme-init.js  首屏主题初始化（独立文件以配合严格 CSP）
shared/              指纹打分引擎与共享协议实现（来自上游，未改动）
worker/              上游请求头校验模块（界面复用；桌面版不含代理功能）
build/               应用图标（.ico / .png）
docs/screenshots/    README 截图
tests/               自动化测试（见下）
```

### 从上游同步指纹库与引擎

- `shared/` 直接来自上游 `shared/` 并保持原样。其中残留的 OpenRouter 协议兼容代码（如 `X-OpenRouter-Metadata`）属于上游协议逻辑，不是桌面版预置服务商，请勿误删；`worker/` 仅提供自定义请求头校验函数供界面复用。
- `web/public/data/`（`manifest.json` 与 `chunks/`）由上游 `web/scripts/sync-data.ts`（上游命令 `bun run sync-data`）生成，依赖上游仓库约 66 MB 的原始 `data/` 目录；本仓库只保存压缩产物，不重复收录生成脚本和原始数据。
- 后续上游新增型号或更新引擎时的同步步骤：
  1. 在完整克隆的上游仓库执行 `bun install && bun run sync-data`，生成压缩指纹库与清单；
  2. 用生成结果替换本仓库 `web/public/data/` 下的 `manifest.json` 与 `chunks/`，并核对新旧文件没有遗留孤儿分片；
  3. 若上游 `shared/` 有更新，对照同步 `shared/`（保持不引入上游额外改动）；若同步上游界面代码，需对照 [`NOTICE.md`](NOTICE.md) 的桌面改动清单保留桌面适配；
  4. 依次运行 `bun run typecheck`、`bun run tests/analyze-fixture.ts`、`node tests/smoke.mjs`、`node tests/audit-layout.mjs` 验证。
- 型号数无需手工同步到测试：冒烟测试从 `bank_index.json` 解压结果读取实际型号数；新手指引文案中的型号数在运行时从内置库读取。

### 测试

```bash
node tests/smoke.mjs                      # 端到端冒烟：须知、新手指引、手动检测、自绘窗口按钮、初始空白默认配置、配置折叠、本地模拟接口 API 取样、网络桥错误透传与安全跳转、导出密钥保护、繁体/英文文案、主题、样本库、关闭重开后草稿自动恢复
bun run tests/analyze-fixture.ts          # 引擎层自检：断言 3 条回答有效且首选命中夹具来源型号，失败以非零退出码结束
node tests/audit-layout.mjs               # 布局审计：三档尺寸及实际展开“高级设置”后的横向溢出检查，溢出、页面报错或高级设置未展开时以非零退出码结束
node tests/agent-api-mcp.mjs              # Agent 接入测试：本地 HTTP 鉴权与防浏览器调用、四协议自动检测、档案零 Key 落盘、预设脱敏、MCP 全部工具与免 Node 运行模式、产物密钥扫描（失败以非零退出码结束）
DUBIAS_EXE=release/win-unpacked/Dubias.exe node tests/smoke.mjs   # 对打包成品执行冒烟
DUBIAS_EXE=release/win-unpacked/Dubias.exe node tests/agent-api-mcp.mjs   # 对打包成品执行 Agent 接入测试（含安装目录普通文件 MCP 与免 Node 模式）
```

说明：

- 冒烟测试会在本机随机端口启动**模拟 API 接口**（列出模型、同源/跨站 307 跳转、SSE 流式返回夹具回答）和一个用于接收跨站跳转探测的第二监听端口，不会访问任何外部服务，也不需要真实密钥；
- 导出配置测试用脚本桩替换 `window.showSaveFilePicker`，直接校验写出的 JSON 内容，不会弹出系统另存对话框；草稿恢复测试会把应用正常关闭并用同一个测试用户数据目录重新启动一次；
- 测试的用户数据目录统一创建在系统临时目录（`os.tmpdir()`）并在结束时自动清理，不会读写本机正式安装版的配置（`%APPDATA%\Dubias`）；测试截图保存在已被 `.gitignore` 忽略的 `tests/output/`；
- `tests/fixtures/replies.json` 是从上游参考样本中截取的少量数字序列，仅用于验证打分链路；
- 测试启动参数带有 `--no-sandbox`，用于在受限的 CI / 沙箱环境中运行测试实例；正式安装版保留 Electron 的完整沙箱。本机运行 Electron 测试前若环境变量 `ELECTRON_RUN_AS_NODE` 被设置，测试脚本会自动移除它。

## Agent 接入（MCP 与本地 API）

桌面版内置两种供外部 Agent 和软件调用的方式，共用同一套打分引擎与本地内置指纹库（90 个型号），**不会联网下载指纹数据，也不会在代码、安装包或配置档案文件中写入你的 API Key**。

![Agent 接入设置弹窗](docs/screenshots/agent-access.png)

### 方式一：MCP（推荐 AI Agent 使用）

MCP 使用标准输入输出（stdio）与客户端通信，**不需要打开桌面窗口、不监听任何网络端口**，可以直接在你电脑上的 Node.js 或桌面应用自带的运行时里独立运行。

1. **一键复制配置**：打开 Dubias 桌面版 → 拉到底部页脚 → 点 **「Agent 接入」** → 在「方式二：MCP」里点「复制」。弹窗里已经自动填好当前安装路径和可执行程序路径，直接合并进你 AI 客户端的 MCP 配置文件（如 Claude Desktop 的 `claude_desktop_config.json` 或 WorkBuddy / Cursor 的 `mcp.json` 的 `mcpServers` 部分）后重启客户端即可。
2. 配置内容形如（界面会自动填好真实绝对路径；由于使用 `ELECTRON_RUN_AS_NODE=1` 调用应用自带的运行时，**即使电脑没有安装 Node.js 也能运行**）：

```json
{
  "mcpServers": {
    "dubias": {
      "command": "C:\\Users\\<你的用户名>\\AppData\\Local\\Programs\\Dubias\\Dubias.exe",
      "args": ["C:\\Users\\<你的用户名>\\AppData\\Local\\Programs\\Dubias\\resources\\agent\\mcp-server.cjs"],
      "env": { "ELECTRON_RUN_AS_NODE": "1" }
    }
  }
}
```

- 如果电脑已安装 Node.js 18+/22+，也可以直接写 `"command": "node"`、去掉 `env` 中的 `ELECTRON_RUN_AS_NODE`（源码仓库运行时直接指向 `electron/mcp-server.cjs` 即可，无需先构建）。
- 独立 MCP 默认把非敏感配置档案保存在 `%APPDATA%\Dubias\api-profiles.json`（可用环境变量 `DUBIAS_USER_DATA` 指定其他目录）。

**MCP 提供的 7 个工具**：

| 工具名 | 作用 | 是否需要 API Key |
| --- | --- | --- |
| `dubias_analyze_replies` | 纯本地离线给已有模型回答打分（不调接口、零费用） | 不需要 |
| `dubias_list_reference_models` | 列出内置 90 个参考型号（支持关键字过滤） | 不需要 |
| `dubias_detect_model` | 对指定接口模型自动出题、取样、打分；支持四协议、`profile` 档案名或 `desktopProfileId` 桌面预设 | 按场景（本地打分不需要；联网检测可用当次 `apiKey`、环境变量或桌面预设代跑） |
| `dubias_list_models` | 拉取指定接口的可用模型列表 | 需要（当次传入或环境变量） |
| `dubias_list_profiles` / `dubias_save_profile` / `dubias_delete_profile` | 查看、保存、删除**非敏感**配置档案（保存时忽略并拒绝落盘 API Key） | 不需要（保存时也不会存 Key） |

### 方式二：本地 HTTP API（推荐其他软件 / 脚本接入）

桌面应用启动后会自动在本机开启一个 HTTP 服务，供其他需要 API 接入的软件调用：

- **监听地址**：只绑定回环地址 `127.0.0.1`（局域网其他电脑无法连接）。默认端口 `17365`（被占用时自动向后顺延），实际端口与访问令牌保存在 `%APPDATA%\Dubias\agent-api.json`，也可在界面「Agent 接入」弹窗直接查看和复制。
- **鉴权与防护**：除 `GET /v1/health` 探活外，所有接口都必须携带请求头 `Authorization: Bearer <访问令牌>`（常量时间比较）；带浏览器 `Origin` 头的请求一律拒绝（403）、不开放 CORS（防本机网页偷偷调用）、请求体限 2 MiB、最多 2 个检测任务并发执行。
- 如需完全关闭这个 HTTP 服务（例如只在隔离环境使用桌面界面），设置环境变量 `DUBIAS_DISABLE_AGENT_API=1` 后启动软件即可。

**HTTP 接口列表**（请求与响应均为 JSON）：

| 方法与路径 | 说明 |
| --- | --- |
| `GET /v1/health` | 健康检查（唯一无需令牌的接口，不返回任何敏感信息） |
| `GET /v1/reference/models` | 返回内置参考型号库列表 |
| `POST /v1/analyze` | 本地离线打分，请求体 `{ "outputs": [{ "text": "...", "expected_count": 300 }, ...], "allowPartial": true }` |
| `POST /v1/models` | 拉取模型列表，请求体 `{ "baseUrl": "...", "apiKey": "...", "format": "openai" }`（`format` 支持 `openai` / `responses` / `anthropic` / `gemini`） |
| `POST /v1/detect` | 提交实时检测任务；默认立即返回 `202` 和 `taskId`，加查询参数 `?wait_ms=90000` 可同步等待最长 90 秒直接拿到结果 |
| `GET /v1/tasks`、`GET /v1/tasks/{id}` | 查询任务列表或单个任务进度与结果（支持 `?wait_ms=` 长轮询；内存保留最近 50 个任务） |
| `POST /v1/tasks/{id}/cancel` | 取消正在运行的检测任务 |
| `GET /v1/profiles`、`POST /v1/profiles`、`DELETE /v1/profiles/{name}` | 管理非敏感命名配置档案（`POST` 保存接口地址、模型名、协议等参数；**永不保存 `apiKey`**） |
| `GET /v1/desktop-profiles` | 读取桌面界面里保存的配置预设，**返回时强制隐去明文密钥**（只给 `hasApiKey` 布尔值） |

`POST /v1/detect` 支持三种指定配置的方式（三选一）：
1. 直接传参：`{ "baseUrl": "https://api.example.com/v1", "apiKey": "当次密钥", "model": "模型名", "format": "openai", "rounds": 1 }`；
2. 用命名档案 + 当次密钥：`{ "profile": "我的档案名", "apiKey": "当次密钥" }`（档案里只存地址与参数，密钥当次给）；
3. 借用桌面已存预设：`{ "desktopProfileId": "预设的id" }` —— **密钥由桌面主进程在内存里直接交给引擎发往该预设的接口地址，全程不经过 HTTP 响应、不写入任何新文件**。

调用示例（`TOKEN` 替换为弹窗或 `agent-api.json` 里的令牌）：

```bash
# 1. 纯本地离线打分（最轻量，不消耗任何 API 额度）
curl -X POST http://127.0.0.1:17365/v1/analyze \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"outputs":[{"text":"12, 47, 203, ...","expected_count":300}]}'

# 2. 实时检测（同步等待最多 90 秒）
curl -X POST "http://127.0.0.1:17365/v1/detect?wait_ms=90000" \
  -H "Authorization: Bearer <TOKEN>" -H "Content-Type: application/json" \
  -d '{"baseUrl":"https://api.example.com/v1","apiKey":"<你的密钥>","model":"gpt-5","format":"openai"}'
```

### 密钥安全边界（重要）

- **不在代码与安装包里**：仓库源码、测试和编译出的 `agent-api.cjs` 不包含任何真实密钥；自动化测试会把测试专用标记密钥注入检测流程后，反向扫描源码文件、`app.asar` 和 `agent-api.cjs`，断言零残留。
- **档案不落 Key**：`api-profiles.json` 永不写入 `apiKey`；保存时即使调用方传了 `apiKey` 也会忽略并在磁盘写入后自检；自定义请求头复用上游 `headerOverrides` 规则，`Authorization`、`x-api-key` 等密钥头会被直接拒绝，无法借请求头变相存密钥。
- **错误也脱敏**：上游接口若在 401/500 报错信息里回显你的密钥，返回给调用方的错误文本也会把密钥替换为 `[REDACTED]`，并过滤常见的 `sk-...` 与 `Bearer ...` 格式。
- **令牌要妥善保管**：本地访问令牌保存在 `%APPDATA%\Dubias\agent-api.json`（仅本机当前用户可读）。拥有令牌的本地程序虽然**读不到**你的明文 Key，但可以**借用**桌面已存预设去请求对应接口地址（间接消耗该接口额度）。请只把令牌配置给你信任的软件，不要上传或分享。
- **隐私口径不变**：桌面界面原有的“当前填写草稿自动记忆”和手动点「保存」的界面预设仍保存在 `%APPDATA%\Dubias` 的本地存储中（与网页版行为一致）；新增的 MCP 与本地 API 档案层则不存任何密钥。

## 隐私

- 指纹比对、界面配置预设、当前草稿、主题与使用须知确认状态均保存在本机用户数据目录（`%APPDATA%\Dubias`）；
- 界面当前填写的 API Key 与配置字段会以明文自动保存在本机用户数据目录，关闭重开后自动恢复；点「保存」还会把它加入界面配置预设列表（如需完全不在磁盘保留密钥，可不在界面填写 Key、改用 MCP 或本地 API 当次传参）。API Key 只会由本机直接发往你填写的接口，不会上传到任何第三方；除向你所填写的接口发起请求外，应用不进行任何网络访问；
- 导出配置文件默认不写入 API Key（自定义请求头如有仍会明文写入）；在确认弹窗中选择「包含 API Key 导出」时，导出的 JSON 内 `apiKey` 为明文，请妥善保管、勿随意外发；
- 外部链接一律交给系统默认浏览器打开，应用内不加载任何远程页面。

## 支持开发（自愿赞助）

本软件个人与团队均可免费使用，下载安装与所有功能均不收取费用。如果它对你有帮助、并愿意支持后续维护与新工具开发，可以通过爱发电自愿赞助：

- 爱发电主页：<https://afdian.com/a/prototype-wwzh>

赞助纯属自愿，不捆绑任何付费功能或额外软件权益；不赞助不影响任何正常使用。

## 许可与致谢

本仓库不是按 MIT 发布的标准开源软件：桌面版整体及桌面版新增、修改部分采用随附的 [`LICENSE`](LICENSE)（Dubias Desktop 免费使用许可证）授权，核心约定为：

- **个人与团队免费使用**：任何个人、团队或单位均可免费安装运行（含内部工作与业务用途），也可为内部使用修改；允许免费转发未修改的完整原版安装包（须附完整许可证与来源说明、不得收费）。
- **禁止销售**：未经作者书面许可，不得出售、转售、出租、收费分发本软件原版或修改版，也不得打包进付费合集、付费资源库等收费商品中销售或提供。
- **禁止抄袭（禁止冒充原创与抹除来源）**：不得删除或篡改版权、许可证与上游署名；不得冒称原创或替换署名发布；未经作者书面许可，不得把修改版重新包装成独立软件产品向不特定公众公开发布（内部使用与向本仓库提交贡献不受此限）。

其中来自上游 [Ikaleio/dubias](https://github.com/Ikaleio/dubias) 的引擎（`shared/`）、参考指纹数据与上游原始代码和素材（MIT，Copyright (c) 2026 xqy2006）仍按 **上游 MIT 许可证**授权，上游许可赋予这些原始部分的权利不受上述条款限制；上游许可证原文见 [`licenses/upstream-MIT.txt`](licenses/upstream-MIT.txt)，使用范围、改动清单与许可关系说明见 [`NOTICE.md`](NOTICE.md)。检测结果免责条款见 `LICENSE` 第 5 节。

界面依赖的第三方组件与字体许可见 `NOTICE.md` 及 `web/package.json`。
