# 前端宿主接入

[`src/frontend.tsx`](src/frontend.tsx) 是单宿主产品入口，导出 `FrontendApp`、`FrontendHost` 和相关类型。WinBox 和 OpenWrt 分别在各自的入口提供稳定的 `FrontendHost` 实例。

```tsx
import { FrontendApp } from './src/frontend'

root.render(<FrontendApp client={client} />)
```

## 共享契约

| 方法 | 约定 |
| --- | --- |
| `read(signal)` | 返回当前的 `HostSnapshot`。只有已经确认停止的服务才报告 `stopped`。底层查询失败通过拒绝 Promise 表达，界面显示状态不可用 |
| `execute(command, signal)` | 执行单条命令并返回操作结束时的快照。已知操作失败且能读取实际状态时，可以返回带 `error` 通知的快照。异常可使用 `HostError` 携带文案键 |
| `readConfiguration(profileId, signal)` | WinBox 按配置档案 ID 读取最后一次成功下载的原始文件。OpenWrt 接收 `null`，读取当前远程来源最后一次成功下载的原始副本。没有文件时返回 `null`，读取失败时拒绝 Promise。返回值只包含文件名和文本 |
| `subscribe(invalidate)` | 可选。宿主状态有变化时通知前端重读，返回取消订阅函数。前端在无订阅时每 15 秒查询，隐藏标签页暂停轮询，恢复可见或上线时刷新 |
| `windowControls` | 可选。桌面宿主提供最小化和关闭行为 |

前端串行提交修改，取消过期读取，保留传输失败前的配置和日志供查看。读取期间收到的新通知合并成一次后续刷新，已完成的有效快照继续更新界面。后端适配器负责传输超时与真正的服务就绪检查。收到中止信号后，丢弃已经失效的返回值，已交给宿主执行的动作仍由宿主负责收尾。日志可返回原文或界面文案键，前端以纯文本显示。

| 页面操作 | 命令 |
| --- | --- |
| 启动、停止、重启、状态或恢复重试 | `start`、`stop`、`restart`、`retry` |
| 切换连接模式或端口范围 | `mode`，桌面值为 `proxy`、`tun`、`mixed`，Web 值为 `config`、`common`、`all` |
| 保存远程地址、更新、恢复上一版 | `saveSource`、`update`、`restore`。`canRestoreConfiguration` 为真时显示恢复入口 |
| 选择、新建、编辑或删除桌面档案 | `selectProfile`、`saveProfile`、`removeProfile`。`saveProfile` 的 `id` 为 `null` 时新建，编辑时保持原 ID。`canManageProfiles` 控制修改入口 |
| 保存开机启动等宿主设置 | `saveSettings`。主题、配色和语言由前端保存 |
| 打开 sing-box Dashboard | `dashboard`。`canOpenDashboard` 为真时启用，由宿主打开已配置的面板 |

## WinBox Windows

在 WinBox 前端入口挂载 `<FrontendApp client={client} mica={mica} />`。固定两仓库的源码提交，保留 WinBox 的 `frontend/dist` 构建链和 Tauri 初始化握手。按原流程注册事件并等待 `waitForEventsReady()`，继续调用 `FrontendReady()`，让托盘、启动和窗口初始化使用现有路径。 [AppContext](https://github.com/Leovikii/WinBox/blob/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf/frontend/src/state/AppContext.tsx) · [Tauri 前端接口](https://github.com/Leovikii/WinBox/blob/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf/frontend/src/api/backend.ts)

| 接入项 | WinBox 对接位置 |
| --- | --- |
| 初始状态与刷新 | 从 `getInitData` 读取核心、模式和档案，转成 `HostSnapshot`。复用 `status`、`core-busy`、`startup-status`、`state-sync` 等事件，并在卸载时注销。流量和日志使用现有事件数据 |
| 启停、重启和模式 | 复用 `handleServiceToggle`、`handleRestartCore`、`handleSwitchMode` 的处理。保留提权、启动确认、停止清理和系统代理恢复的路径。IPC 异常转成界面可处理的错误或已确认的状态 |
| 配置档案 | 对接 `SelectProfile`、`AddProfile`、`EditProfile`、`DeleteProfile`、`UpdateActiveProfile`。配置预览需要在 Rust 侧按档案 ID 定位已下载副本，并返回文件名和原文。`active_profile_path` 可作为现有定位逻辑的参考 |
| 设置、Dashboard 和窗口 | 延续 `SetAutoConnect`、`SetCloseBehavior`、`OpenDashboard`、`Minimize` 及现有关闭事件。关闭按钮沿用询问、托盘或退出偏好 |

### Windows 构建

WinBox CI 使用 Node.js `24.14.0`、稳定版 Rust 和 `x86_64-pc-windows-msvc` 目标。Windows 开发机需准备 MSVC 构建工具与 WebView2。在 WinBox 根目录运行以下命令可验证原前端和本地未签名 NSIS 安装包的构建链。 [Tauri Windows 前置依赖](https://v2.tauri.app/start/prerequisites/)

```powershell
npm ci --prefix frontend --no-audit --no-fund
npm run build --prefix frontend
npm exec --prefix frontend -- tauri build --target x86_64-pc-windows-msvc --bundles nsis --no-sign -- --locked
```

`tauri build` 会通过 WinBox 的 `beforeBuildCommand` 自动重建前端。安装包位于 `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/`。保留 WinBox 现有 CI 的正式签名与更新发布流程。 [Tauri 配置](https://github.com/Leovikii/WinBox/blob/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf/src-tauri/tauri.conf.json) · [Windows 构建工作流](https://github.com/Leovikii/WinBox/blob/3af7d1e9f33b5a9a6e63416bb2cac9a830891ccf/.github/workflows/build-and-release.yml)

### Windows Mica

Windows 宿主确认平台支持后，可给 `FrontendApp` 传入固定的 `WindowsMica` 对象。`setWindowTheme` 可接 WinBox 原有的 Tauri `set_window_theme` 命令。成功时由宿主绘制窗口底层，前端使用 WinUI 3 的 `LayerFillColorDefaultBrush` 对应色值渲染内容卡片。三种配色只改变强调色。Mica 调用失败时前端回退到当前配色的不透明背景。 [Windows Mica](https://learn.microsoft.com/en-us/windows/apps/design/style/mica) · [WinUI 3 主题资源](https://github.com/microsoft/microsoft-ui-xaml/blob/main/controls/dev/CommonStyles/Common_themeresources_any.xaml)

## 浏览器验收入口

- `?view=compare` 在同一页试用两端和异常场景。
- `?product=web` 与 `?product=desktop` 使用 `FrontendApp` 单宿主入口和同一份模拟适配器。

本阶段通过模拟适配器验证前端契约。Tauri IPC、OpenWrt HTTP 和设备实机验证分别进入各宿主的接入阶段。
