# sing-ui 开发计划

**版本** 0.4 · **状态** P1 已验收，准备 P2 Windows 接入 · **日期** 2026-11-28

`sing-ui` 是 WinBox（Windows、后续 Linux 桌面）和 Sing WebUI（OpenWrt）共用的前端项目。首版交付可独立运行的双端浏览器预览。下一阶段把共享前端接入 WinBox，构建本地 Windows 程序，并用真实窗口和后端反馈继续调整 UI。启动、构建与操作测试见 [README](README.md)。

## 1. 交付范围

| 阶段 | 交付物 | 完成条件 |
| --- | --- | --- |
| **P0 · 设计基准** | WinBox 源码基线、依赖版本、界面和动效记录、源码来源声明 | 固定 WinBox 提交 `3af7d1e9`，核对四卡、主题和各项动效 |
| **P1 · 首个前端** | 同一套 React 和 Fluent UI 组件、WinBox 和 OpenWrt 预览、模拟操作、本地运行文档 | 支持 400 px 桌面、响应式网页和并排预览，状态与交互可在浏览器验证 |
| **P2 · WinBox 验证** | WinBox Windows 共用前端实际接入、打包验证和迁移记录 | Windows 实机通过状态、启停、失败恢复及宿主回归用例 |
| **P3 · OpenWrt 接入** | Sing WebUI 正式网页、Go HTTP 适配、安装与恢复验证 | 在指定路由器和固件上完成启停、配置与端口切换、重启和保留设置的固件升级验收 |
| **P4 · Linux 桌面接入** | 同一桌面入口接入 Linux 上的 Rust + Tauri 宿主 | 在指定发行版完成构建、权限处理、实际启停及退出清理验证 |

P3 和 P4 可在 P2 完成后独立推进。P1 的速率图和日志使用示例数据，随实际宿主支持能力接入真实数据。节点选择及 `Rule` / `Global` 由已有 sing-box Dashboard 管理。

## 2. 已有基础与技术方案

WinBox 已使用 React、TypeScript、Vite、Fluent UI v9 和 Tauri 2。首版对齐其 React、Vite、Fluent 组件版本，直接沿用主题、页面动效、弹窗实现、流量组件和图标。Windows 界面按 [Windows 应用设计指南](https://learn.microsoft.com/en-us/windows/apps/design/) 审阅。WinBox 的 Tauri 状态与命令在 P2 接入。 [WinBox 源码基准](https://github.com/Leovikii/WinBox/tree/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf)

| 层 | 方案 |
| --- | --- |
| 共享前端 | React + TypeScript + Fluent UI v9，通过 WinBox 的 Fluent Provider 主题和共享 CSS 布局还原界面。依赖由 pnpm 锁文件固定 |
| 浏览器预览 | Vite 构建静态页面，预览使用内存中的模拟宿主。开发入口可切换布局、主题和运行场景 |
| 桌面入口 | P1 在浏览器呈现 WinBox 窄窗。P2 由 WinBox 的现有 Vite 入口经 `AppContext`、Tauri 命令及事件驱动共享组件。 [WinBox 打包配置](https://github.com/Leovikii/WinBox/blob/main/src-tauri/tauri.conf.json) |
| OpenWrt 入口 | 正式 Web 页面放在 `sing-ui`，由 Sing WebUI 宿主构建并内置。浏览器用 `fetch` 调同源 HTTP API，Go 服务用 `net/http` 提供 API，用 `go:embed` 内置构建产物。 [Go 静态资源嵌入](https://pkg.go.dev/embed) |

首版使用单个 Vite 项目。共享组件与浏览器模拟状态分开维护。

```text
sing-ui/
  src/ui/             WinBox 主题、仪表盘、设置页、动效和界面类型
  src/preview/        双端浏览器预览和模拟宿主状态
  src/styles.css      两端共用布局与控件样式
  tests/              模拟状态回归
```

跨仓库分发方式在 P2 根据 WinBox 构建流程确定。候选方案是在宿主 CI 固定前端提交并复现构建。宿主独立发布和回退。 [Tauri 与 Vite 集成](https://v2.tauri.app/start/frontend/vite/) · [Fluent UI React v9](https://fluent2.microsoft.design/get-started/develop)

## 3. 第一阶段接口与界面

`FrontendApp` 是正式单宿主入口。仪表盘与设置页由 `FrontendHost` 驱动，浏览器验收使用 `src/preview` 内的模拟适配器。正式宿主接入按 P2 / P3 执行，接口和验收入口见 [前端宿主接入](FRONTEND_HOST.md)。

| 输入或场景 | 界面行为 |
| --- | --- |
| 首次查询、状态未知或连接失效 | 显示加载或无法获取状态，可重试。已知状态失效时标明过期，避免将失联显示为已停止 |
| 已停止、运行中 | 显示实际状态和对应主操作。可选显示宿主已经取得的核心版本 |
| 启动中、停止中 | 显示对应等待文案，阻止连续提交。宿主用事件或重新查询确认状态，再结束等待 |
| 操作失败或超时 | 在控件旁显示可理解的原因并重新获取状态。宿主决定是否提供补救操作，WinBox 继续走现有提权或配置引导 |
| 核心缺失、配置未就绪、权限不足 | 明确说明原因。宿主按现有能力允许补救、要求授权或禁用操作 |

首次启动、重新打开页面、操作完成和连接恢复时同步状态。WinBox 继续消费既有 Tauri 事件。正式 Web 页根据实机结果选择低频的页面可见时刷新，在操作进行中短时轮询，切到后台时暂停常规刷新。若动作超时后服务才变更，界面以最新确认状态为准；旧响应不得覆盖更新状态。

**布局与文案。** 两端纵向保留状态、配置、Mode 和日志四张卡。OpenWrt 在 Mode 原位使用「按配置」「常用端口」「全部端口」三段，沿用 WinBox 的滑块、按钮归位和卡片展开动效。平台与前端版本显示在设置的「关于」。预览在宽屏可并排，窄屏按可用宽度调整卡片间距与控件。两端可在设置切换简体中文或英文，产品默认沿用 WinBox 英文和 OpenWrt 简体中文。浏览器保存语言偏好。 [WinBox 窗口尺寸](https://github.com/Leovikii/WinBox/blob/main/src-tauri/tauri.conf.json#L12) · [Fluent 布局](https://fluent2.microsoft.design/layout)

**配置预览。** 两端复用只读 JSON 弹窗。打开时调用宿主接口，读取选中云端配置最后一次成功下载的原始副本。演示宿主使用示例。弹窗同时支持读取本地文件原文，并显示加载、缺文件和重试状态。

**配色与窗口材质。** 首版仅有粉、紫、蓝三种配色，网页默认蓝色深色。使用 Catppuccin Mocha 的 Pink、Mauve、Blue 强调色。浏览器、OpenWrt 和无 Mica 的桌面使用完整的深浅配色。Windows 宿主启用 Mica 后，由宿主绘制窗体底层，内容卡片使用 WinUI 3 的中性叠层色，配色切换仅影响强调色。 [Catppuccin 色板](https://catppuccin.com/palette/) · [Windows Mica](https://learn.microsoft.com/en-us/windows/apps/design/style/mica)

## 4. 实施顺序与工作量

| 工作项 | 实施内容 | 估算 |
| --- | --- | --- |
| **P0 · 记录基线** | 固定 WinBox 提交，保留来源声明，确认原版待机、运行、主题和设置动效 | 已落实 |
| **P1a · 建立共享前端** | 建立 TypeScript、Vite、pnpm 锁文件及构建入口，复用 WinBox 主题、弹窗和动效，实作四卡仪表盘 | 已落实 |
| **P1b · 浏览器预览** | 组装双端预览，加入模拟操作和失败场景，交付本地测试说明 | 已落实 |
| **P2 · WinBox 实测** | 按 WinBox 原有状态映射和动作接入共享组件，核对窗口样式和行为，验证打包与既有功能，记录固定依赖版本和回退方式 | 1.5–3 人日 |

P2 的估算基于现有 WinBox 可构建且 Windows 实机可用。签名流水线和分发许可另行确认。P3、P4 在确定目标设备或发行版后估算。

**许可与发布。** WinBox 当前公布的是 MIT 许可。提取源码时记录来源提交，保留原版权声明和许可文本。`sing-ui` 初始化时采用 GPL v3，公开分发将共享代码打入 WinBox 或 Go 二进制前，需要确认组合产物及对应源码的分发条款。如果两宿主需要按宽松许可维护，建议先由权利人确认是否可将共享前端整体采用 MIT，再据此更新仓库声明。也可保留当前 GPL 路线，由各宿主明确适用的发布条款。许可方案以审核结果为准。 [WinBox MIT 许可](https://github.com/Leovikii/WinBox/blob/main/LICENSE)

## 5. 第一阶段验收

| 验收项 | 通过标准与证据 |
| --- | --- |
| P1 构建 | 使用锁文件安装。`pnpm test` 和 `pnpm build` 通过。预览产物可用本地静态服务打开，运行时无需 CDN |
| P1 共用边界 | 浏览器内两端导入同一个 `Dashboard` 和 `SettingsPage`。模拟状态在独立目录 |
| P1 状态与交互 | 预览可验证待机、运行、启停中、配置更新、失败、状态不可用和重试 |
| 外观与可访问性 | 记录 360 px、约 400 px 和 1280 px 关键页面截图，在浅色和深色主题下检查文字、错误提示、焦点、键盘操作、长文案和水平溢出 |
| P1 交付材料 | README 包含安装、预览与构建命令、测试操作和设计基准 |

P1 在 Edge 验证了生产构建的双端操作，以及 360、400、1280 px 下的深浅色布局和键盘操作。模拟宿主另覆盖连续状态通知、读取失败后的恢复、配置原文读取与重试，以及 Windows Mica 主题切换和回退。

## 6. 后续宿主计划

### P2 · WinBox Windows

1. 在 WinBox `3af7d1e9` 建立可复现的 Windows AMD64 基线，记录 WinBox 和 `sing-ui` 的提交号及构建命令。先验证现有 WinBox 能本地启动，再接上共享入口。 [WinBox 基线](https://github.com/Leovikii/WinBox/tree/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf)
2. 在 WinBox 侧实现桌面 `FrontendHost`，沿用既有核心管理、提权、系统代理和托盘流程。先接真实状态、启停和模式，随后接配置档案、设置、日志、流量、Dashboard 和窗口控制。 [宿主接入顺序](FRONTEND_HOST.md#winbox-windows)
3. 构建本地 Windows 安装包并验收核心缺失、配置缺失、取消提权、启动失败、异常退出、代理恢复和托盘退出。记录安装包对应的两仓库提交，在接入分支上对照原入口并保留回滚提交。
4. 以实机结果驱动 UI 调整。检查 400 × 720 窄窗和 Windows 显示缩放下的四卡布局、长档案名、错误反馈、键盘焦点及托盘返回。分别验证 Mica 可用和回退时的深浅主题，切换粉、紫、蓝时核对面板中性叠层。共享组件调整后复跑 OpenWrt 浏览器预览。

### P3 · OpenWrt

正式 Web 页以**服务状态与启停、远程配置、端口范围**为主，可在配置了 Dashboard 时提供跳转。界面区分核心状态、配置更新时间和进行中的操作。建议在 Go 宿主稳定后加入独立的核心版本查询及更新区块，更新来源、版本验证和回滚按目标固件另行验收。面板自身的版本更新与 sing-box 更新分别处理。

「sing-box 开机启动」与「启动延迟」默认开启。启用开机启动时才显示延迟开关，关闭开机启动会保留上次的延迟选择。延迟关闭时在开机流程中立即启动，开启时使用固定时长，暂定 30 秒并在目标路由器上验证。该延迟仅用于核心的开机启动，面板启动与手动操作各自独立。浏览器预览可切换开关，实际调度在 P3 接入。

1. **先连通服务。** 选一台参考路由器，确认 OpenWrt 固件系列、CPU 架构、存储空间、软件包来源、实际配置路径和原生 sing-box 服务行为。Go 调用系统 init 服务，并查询 `ubus` / `procd` 返回的实际状态。Sing-Man 作为需求参考，部署使用新项目自己的 Go 服务。管理 API 限定在受控管理网络，变更操作必须经过认证和同源保护。 [OpenWrt 服务实现](https://github.com/openwrt/openwrt/blob/main/package/base-files/files/etc/rc.common)
2. **再接配置。** 支持保存 HTTPS 配置地址、立即更新、显示最近一次成功时间。Go 保存下载的原始配置和生成的生效配置，设置下载超时和大小上限，日志和错误反馈隐藏地址中的敏感部分。统一串行处理下载更新和端口切换，对候选文件执行 `sing-box check`，通过后原子替换。原本运行的服务重启并检查就绪，失败恢复上一份配置和原运行状态。原本停止时保存配置，待下次启动应用。通过操作记录和提交顺序处理应用中断后的恢复。 [sing-box 配置文档](https://sing-box.sagernet.org/configuration/)
3. **按模板覆盖端口范围。** 「按配置」保留原始端口规则。「常用端口」采用 Linux 模板的端口集合。「全部端口」解除 TCP 和 UDP 的端口筛选，流量仍走现有分流规则。每次从原始配置生成结果，只覆盖已识别的 TCP 和 UDP 端口分支，保留其余路由和 DNS 规则。模板不匹配时保留生效配置并提示原因。建议跨重启保存选择，远程更新时使用相同模式生成新配置。

   Linux 模板 `route.rules` 的 `bypass` 分支定义的常用端口如下。

   - TCP `21, 22, 25, 80, 110, 143, 443, 465, 587, 853, 990, 993, 995, 5222, 5223, 5228, 5229, 5230, 8080, 8443`
   - UDP `443, 8443`

   端口清单来自 `misc` 仓库的 `sing-sub/templates/linux.json`。首版在浏览器模拟选择，端口规则生成与设备验证归 P3。
4. **自动安装与恢复。** 计划由安装脚本下载匹配架构的已校验二进制，再由二进制注册自身的 `procd` 服务、启用自启并维护专用 `keep.d` 清单。通过 `sysupgrade -l` 核对面板程序、服务脚本、自启链接、面板配置、清单本身及 sing-box 实际配置路径。用户执行一次安装即可，无需手工编辑 OpenWrt 配置。面板和 sing-box 分别托管。保留设置的升级后，先启动面板，再按记录恢复核心依赖和原自启策略；兼容包暂不可用时，面板可显示原因和重试状态。清空设置或更换架构的刷机需要独立的预装或迁移方案。 [OpenWrt 固件备份实现](https://github.com/openwrt/openwrt/blob/main/package/base-files/files/sbin/sysupgrade)

**实机验收。** 覆盖安装、重装、断网打开面板、启停、配置下载异常、校验失败、重启失败回滚、端口切换与恢复、路由器重启、保留设置的固件升级及升级后恢复。记录安装占用、空闲内存、手机首次打开页面和配置切换期间的断流时间。以参考设备实测建立资源基线，再决定额外支持的架构。

### P4 · Linux 桌面

WinBox 当前仅编译 Windows AMD64。Linux 工作由桌面宿主完成，依次验证目标发行版的 WebView 构建，补齐平台层的进程与权限管理，再用现有桌面入口接通真实状态和启停。系统代理、TUN、桌面托盘、自启和签名分发按目标发行版与桌面环境定义验收范围。普通 Linux 上的浏览器 Web 管理如有需求，可另评估在 Sing WebUI 增加 `systemd` 宿主实现。 [WinBox 当前平台限制](https://github.com/Leovikii/WinBox/blob/main/src-tauri/src/lib.rs#L1) · [Tauri Linux 构建依赖](https://v2.tauri.app/start/prerequisites/)

## 7. 阶段决定

| 决定 | 建议 | 最晚确认时间 |
| --- | --- | --- |
| 第一阶段边界 | P1 交付通过浏览器验收的共享前端，真实宿主接入分别进入 P2 / P3 | 2026-11-28 已确定 |
| 桌面入口归属 | `sing-ui` 提供共享产品入口和桌面预览，WinBox 负责 Tauri 宿主与 Windows 打包 | 进入 P2 时固定两仓库提交 |
| 共享代码许可 | 当前沿用 GPL v3，跨仓库公开分发前明确组合产物的分发安排 | 跨仓库公开分发前 |
| OpenWrt 支持范围 | 先选用户现有路由器和固件，确认端口选项持久化，以及是否要求首个设备版本提供内核在线升级 | 开始 P3 前 |
| Linux 桌面范围 | 先指定一个发行版及桌面环境，先验证基本启停、权限和退出清理 | 开始 P4 前 |
